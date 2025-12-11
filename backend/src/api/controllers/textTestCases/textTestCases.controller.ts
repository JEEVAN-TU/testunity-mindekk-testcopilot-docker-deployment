import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { TestCaseModel } from '../../models/testCases.model';
import { AIConfigModel } from '../../models/aiConfig.model';
import { AIGenerationHistoryModel } from '../../models/aiGenerationHistory.model';
import { generateTestCasesWithLLM, reviewTestCases } from '../../utils/llmService';
import { getMaxTestCaseNumber } from '../../services/testCases.service';
import mongoose from 'mongoose';

// Sanitize input to prevent malicious content
function sanitizeInput(input: string): string {
    return input
        .replace(/<[^>]*>/g, '')        // Remove HTML tags
        .replace(/javascript:/gi, '')    // Remove javascript: protocol
        .replace(/on\w+\s*=/gi, '')      // Remove event handlers
        .replace(/<script/gi, '')        // Extra script protection
        .trim();
}

// Validate input length and content
function validateInput(requirements: string, userFlow?: string): { valid: boolean; error?: string } {
    const MAX_REQUIREMENTS_LENGTH = 5000;
    const MAX_FLOW_LENGTH = 2000;
    const MIN_REQUIREMENTS_LENGTH = 50;
    const MAX_WORDS = 1000;

    // Check requirements
    if (!requirements || requirements.trim().length < MIN_REQUIREMENTS_LENGTH) {
        return { valid: false, error: `Requirements must be at least ${MIN_REQUIREMENTS_LENGTH} characters` };
    }

    if (requirements.length > MAX_REQUIREMENTS_LENGTH) {
        return { valid: false, error: `Requirements cannot exceed ${MAX_REQUIREMENTS_LENGTH} characters` };
    }

    const requirementsWordCount = requirements.trim().split(/\s+/).filter(w => w.length > 0).length;
    if (requirementsWordCount > MAX_WORDS) {
        return { valid: false, error: `Requirements cannot exceed ${MAX_WORDS} words` };
    }

    // Check for suspicious patterns
    const suspiciousPatterns = /<script|javascript:|onerror=|onclick=|eval\(|expression\(/i;
    if (suspiciousPatterns.test(requirements)) {
        return { valid: false, error: 'Invalid content detected in requirements' };
    }

    // Check user flow if provided
    if (userFlow) {
        if (userFlow.length > MAX_FLOW_LENGTH) {
            return { valid: false, error: `User flow cannot exceed ${MAX_FLOW_LENGTH} characters` };
        }

        if (suspiciousPatterns.test(userFlow)) {
            return { valid: false, error: 'Invalid content detected in user flow' };
        }
    }

    return { valid: true };
}

export const generateTestCasesFromTextInput = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    const startTime = Date.now();
    console.log(`[${requestId}] Received request to generate test cases from text`, {
        headers: { ...req.headers, authorization: req.headers.authorization ? '***' : 'missing' },
        body: { 
            ...req.body, 
            requirements: req.body.requirements ? `${req.body.requirements.substring(0, 50)}...` : 'missing',
            userId: req.body.userId ? '***' : 'missing'
        },
        query: req.query
    });

    try {
        const { requirements, userFlow, userId, metadata } = req.body;
        const projectId = req.headers['project-id'] as string;

        // Validate project ID
        if (!projectId) {
            const errorMsg = 'Create or select a project before generating test cases';
            console.error(`[${requestId}] ${errorMsg}`);
            return res.status(400).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        // Validate required fields
        if (!requirements || !userId) {
            const errorMsg = 'requirements and userId are required in the request body';
            console.error(`[${requestId}] ${errorMsg}`);
            return res.status(400).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        // Sanitize inputs
        const sanitizedRequirements = sanitizeInput(requirements);
        const sanitizedUserFlow = userFlow ? sanitizeInput(userFlow) : undefined;

        // Validate inputs
        const validation = validateInput(sanitizedRequirements, sanitizedUserFlow);
        if (!validation.valid) {
            console.error(`[${requestId}] Validation failed:`, validation.error);
            return res.status(400).json({
                success: false,
                message: validation.error,
                requestId
            });
        }

        console.log(`[${requestId}] Fetching AI configuration for project`);
        
        // Get AI configuration
        let aiConfig = await AIConfigModel.findOne({ projectId });
        
        // Create default config if not exists
        if (!aiConfig) {
            console.log(`[${requestId}] No AI config found, creating default`);
            aiConfig = await AIConfigModel.create({
                projectId,
                userId,
                detailLevel: 'comprehensive',
                llmModel: 'gpt-4o',
                testCaseTypes: ['Functional', 'UI/UX'],
                aboutProject: '',
                autoReview: false,
                apiKeys: {
                    openai: process.env.OPENAI_API_KEY // Fallback to environment variable
                }
            });
        }

        console.log(`[${requestId}] Using AI config:`, {
            detailLevel: aiConfig.detailLevel,
            llmModel: aiConfig.llmModel,
            testCaseTypes: aiConfig.testCaseTypes,
            autoReview: aiConfig.autoReview
        });
        console.log(`[${requestId}] Requirements length:`, sanitizedRequirements.length, 'characters');
        console.log(`[${requestId}] Has user flow:`, !!sanitizedUserFlow);

        // Call LLM service to generate test cases
        const response = await generateTestCasesWithLLM(aiConfig, {
            requirements: sanitizedRequirements,
            userFlow: sanitizedUserFlow
        }).catch(error => {
            console.error(`[${requestId}] Error from LLM service:`, error.message);
            throw new Error(`LLM service error: ${error.message}`);
        });

        if (!response || !response.testCases || response.testCases.length === 0) {
            const errorMsg = 'Failed to generate test cases from the provided text';
            console.error(`[${requestId}] ${errorMsg}`);
            return res.status(500).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        console.log(`[${requestId}] LLM service returned ${response.testCases.length} test cases`);

        // Auto-review if enabled
        let finalTestCases = response.testCases;
        if (aiConfig.autoReview) {
            console.log(`[${requestId}] Auto-reviewing test cases`);
            finalTestCases = await reviewTestCases(aiConfig, response.testCases);
            console.log(`[${requestId}] Review complete`);
        }

        // Get max test case number to ensure proper sequencing
        const maxNumber = await getMaxTestCaseNumber(projectId);
        console.log(`[${requestId}] Max test case number:`, maxNumber);

        // Prepare test cases for database
        const testCasesToSave = finalTestCases.map((testCase: any, index: number) => {
            const newNumber = maxNumber + index + 1;
            const paddedNumber = String(newNumber).padStart(3, '0');
            const testCaseId = `TC${paddedNumber}`;

            // Get expected results array (handle both singular and plural)
            const expectedResults = Array.isArray(testCase.expectedResults) 
                ? testCase.expectedResults 
                : (Array.isArray(testCase.expectedResult) 
                    ? testCase.expectedResult 
                    : [testCase.expectedResult || testCase.expectedResults || '']);

            // Define step type
            type TestStep = string | { stepDescription?: string; action?: string };
            
            // Convert steps to proper format
            const convertedSteps = Array.isArray(testCase.steps)
                ? testCase.steps.map((step: TestStep, idx: number) => {
                    const stepObj = typeof step === 'string' ? { stepDescription: step, action: step } : step;
                    return {
                        stepNumber: idx + 1,
                        stepDescription: stepObj.stepDescription || '',
                        action: stepObj.action || stepObj.stepDescription || '',
                        expectedResult: expectedResults[idx] || expectedResults[0] || '',
                        actualResult: '',
                        stepStatus: 'skipped' as const,
                    };
                })
                : [];

            // Convert preCondition to string if it's an array
            let preConditionStr = '';
            if (testCase.preCondition) {
                preConditionStr = Array.isArray(testCase.preCondition) 
                    ? testCase.preCondition.join('; ') 
                    : testCase.preCondition;
            } else if (testCase.preConditions) {
                preConditionStr = Array.isArray(testCase.preConditions) 
                    ? testCase.preConditions.join('; ') 
                    : testCase.preConditions;
            }

            return {
                _id: new mongoose.Types.ObjectId(),
                testCaseId,
                projectId: new mongoose.Types.ObjectId(projectId),
                title: testCase.title || 'Untitled Test Case',
                description: testCase.description || '',
                preCondition: preConditionStr,
                steps: convertedSteps,
                expectedResult: expectedResults,
                actualResult: Array.isArray(testCase.actualResult) 
                    ? testCase.actualResult 
                    : [testCase.actualResult || ''],
                passFail: testCase.passFail || '',
                status: 'ToDo' as const,
                automationStatus: 'AUTOMATED' as const, // AI-generated test cases are automated
                priority: (testCase.priority || 'medium').toLowerCase() as 'low' | 'medium' | 'high',
                typeOfTestCase: testCase.typeOfTestCase || testCase.type || 'Functional',
                createdBy: new mongoose.Types.ObjectId(userId),
                updatedBy: new mongoose.Types.ObjectId(userId),
                owner: new mongoose.Types.ObjectId(userId),
                tags: testCase.tags || [],
                sourceType: 'text' as const,
                isAiGenerated: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };
        });

        // Save to database
        const savedTestCases = await TestCaseModel.insertMany(testCasesToSave);
        console.log(`[${requestId}] Successfully saved ${savedTestCases.length} test cases to database`);

        // Log generation history
        try {
            const processingTime = (Date.now() - startTime) / 1000;
            await AIGenerationHistoryModel.create({
                projectId,
                userId,
                generationType: 'text',
                testCasesGenerated: savedTestCases.length,
                aiConfig: {
                    llmModel: aiConfig.llmModel,
                    detailLevel: aiConfig.detailLevel,
                    testCaseTypes: aiConfig.testCaseTypes,
                    autoReview: aiConfig.autoReview,
                    checkerModel: aiConfig.checkerModel
                },
                context: sanitizedUserFlow || undefined,
                testCaseIds: savedTestCases.map(tc => tc._id),
                processingTime
            });
            console.log(`[${requestId}] Generation history logged`);
        } catch (historyError: any) {
            console.error(`[${requestId}] Failed to log generation history:`, historyError.message);
            // Don't fail the request if history logging fails
        }

        return res.status(200).json({
            success: true,
            message: `Successfully generated ${savedTestCases.length} test cases`,
            testCases: savedTestCases,
            count: savedTestCases.length,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error generating test cases from text:`, error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate test cases from text',
            requestId
        });
    }
};
