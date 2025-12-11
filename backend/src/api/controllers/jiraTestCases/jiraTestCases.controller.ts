import { Request, Response } from 'express';
import { JiraService } from "../../services/jiraTestCases.service";
import { generateTestCasesFromOpenAIForJiraStories } from "../../utils/openApi";
import { TestCaseModel } from "../../models/testCases.model";
import { Types } from 'mongoose';
import { getMaxTestCaseNumber } from "../../services/testCases.service";
import { AIGenerationHistoryModel } from '../../models/aiGenerationHistory.model';
import { AIConfigModel } from '../../models/aiConfig.model';

const stripMarkdownCodeFences = (text: string): string => {
    return text
        .replace(/^```json\s*\n?/i, '') 
        .replace(/^```\s*\n?/i, '')      
        .replace(/\n?```\s*$/i, '')     
        .trim();
};

export const getJiraProjects = async (req: Request, res: Response) => {
    const startTime = Date.now();
    const log = (message: string, data?: any) => {
        console.log(`[${Date.now() - startTime}ms] ${message}`, data || '');
    };

    try {
        const { jiraAccessToken, hostUrl, email, userId } = req.body;
        const projectId = req.headers['project-id'] as string;
        
        log('=== JIRA PROJECTS REQUEST ===');
        log('Request body:', { 
            hasToken: !!jiraAccessToken,
            hostUrl: hostUrl || 'missing',
            email: email || 'missing',
            userId: userId || 'missing'
        });
        log('Headers:', { 
            'project-id': projectId || 'missing',
            'content-type': req.headers['content-type']
        });

        // Validate required parameters
        const missing = [];
        if (!jiraAccessToken) missing.push('jiraAccessToken');
        if (!hostUrl) missing.push('hostUrl');
        if (!email) missing.push('email');
        
        if (missing.length > 0) {
            log('Missing required parameters', { missing });
            return res.status(400).json({
                success: false,
                message: `Missing required parameters: ${missing.join(', ')}`
            });
        }

        // Normalize host URL
        let normalizedHostUrl = hostUrl.trim();
        normalizedHostUrl = normalizedHostUrl.replace(/^https?:\/\//i, ''); // Remove protocol (case-insensitive)
        normalizedHostUrl = normalizedHostUrl.replace(/\/$/, ''); // Remove trailing slash
        
        log('Creating Jira service instance', { 
            normalizedHostUrl,
            email: email.substring(0, 3) + '...' // Log partial email for security
        });
        
        const jiraService = new JiraService();
        
        try {
            log('Initializing Jira client...');
            await jiraService.initJiraClient(normalizedHostUrl, email, jiraAccessToken);
            log('Jira client initialized successfully');
            
            log('Fetching projects from Jira...');
            const projects = await jiraService.getProjects();
            log(`Received ${projects?.length || 0} projects from Jira service`);
            
            if (!projects || !Array.isArray(projects)) {
                log('Invalid projects response', { 
                    type: typeof projects,
                    isArray: Array.isArray(projects),
                    projects: projects
                });
                return res.status(500).json({
                    success: false,
                    message: 'Invalid response format from Jira API',
                    error: 'Expected an array of projects',
                    received: projects ? 'Non-array response' : 'Null/undefined response'
                });
            }
            
            if (projects.length === 0) {
                log('No projects found for the given credentials');
                return res.status(200).json({
                    success: true,
                    message: 'No projects found for the given credentials',
                    data: { projects: [] }
                });
            }
            
            log(`Formatting ${projects.length} projects...`);
            const formattedProjects = projects.map(p => ({
                id: p.id,
                key: p.key,
                name: p.name || `Project ${p.key}`,
                projectTypeKey: p.projectTypeKey || 'unknown',
                simplified: p.projectTypeKey === 'software',
                avatarUrls: p.avatarUrls || {}
            }));
            
            log('Sending successful response with projects');
            return res.status(200).json({
                success: true,
                message: `Successfully fetched ${formattedProjects.length} projects`,
                data: {
                    projects: formattedProjects
                }
            });
            
        } catch (error: any) {
            log('Jira API error', {
                message: error.message,
                status: error.response?.status,
                data: error.response?.data
            });
            
            let statusCode = 500;
            let errorMessage = 'Failed to fetch Jira projects';
            
            if (error.response) {
                statusCode = error.response.status || 500;
                if (statusCode === 401) {
                    errorMessage = 'Authentication failed. Please check your Jira credentials.';
                } else if (statusCode === 403) {
                    errorMessage = 'Permission denied. Your account may not have access to view projects.';
                } else if (statusCode === 404) {
                    errorMessage = 'Jira API endpoint not found. Please check the Jira host URL.';
                }
            } else if (error.request) {
                errorMessage = 'No response received from Jira. Please check your network connection and Jira host URL.';
            }
            
            return res.status(statusCode).json({
                success: false,
                message: errorMessage,
                error: error.message,
                details: error.response?.data || undefined
            });
        }
        
    } catch (error: any) {
        log('Unexpected error in getJiraProjects', {
            message: error.message,
            stack: error.stack
        });
        
        return res.status(500).json({
            success: false,
            message: 'An unexpected error occurred while fetching Jira projects',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const getJiraEpicsForProject = async (req: Request, res: Response) => {
    try {
        const { jiraAccessToken, hostUrl, email, projectId } = req.body;
        console.log('Request body:', { jiraAccessToken: !!jiraAccessToken, hostUrl, email, projectId });
        
        const normalizedHostUrl = hostUrl.endsWith('/') ? hostUrl.slice(0, -1) : hostUrl;

        if (!jiraAccessToken || !normalizedHostUrl || !email || !projectId) {
            console.error('Missing required parameters:', { 
                jiraAccessToken: !!jiraAccessToken,
                normalizedHostUrl,
                email: !!email,
                projectId: !!projectId
            });
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters'
            });
        }

        const jiraService = new JiraService();
        await jiraService.initJiraClient(normalizedHostUrl, email, jiraAccessToken);
        
        // Get the epics from Jira
        const epics = await jiraService.getEpics(projectId);
        console.log('Jira epics response:', JSON.stringify(epics, null, 2));
        
        // Transform the response to match frontend expectations
        const stories = epics.map((epic: any) => ({
            id: epic.id,
            key: epic.key,
            summary: epic.fields?.summary || 'No summary',
            status: epic.fields?.status?.name || 'Unknown',
            assignee: epic.fields?.assignee?.displayName || 'Unassigned',
            created: epic.fields?.created || new Date().toISOString(),
            updated: epic.fields?.updated || new Date().toISOString(),
            priority: epic.fields?.priority?.name || 'Medium',
            description: epic.fields?.description || '',
            labels: epic.fields?.labels || []
        }));

        const result = {
            data: {
                Stories: stories
            }
        };
        
        console.log('Sending response:', JSON.stringify(result, null, 2));
        return res.status(200).json(result);

    } catch (error: any) {
        console.error('Error in getJiraEpicsForProject:', error);
        console.error('Error stack:', error.stack);
        return res.status(500).json({
            success: false,
            message: 'Internal server error while fetching Jira stories',
            error: error.message,
            stack: error.stack
        });
    }
};

export const generateTestCasesFromJiraStoryId = async (req: Request, res: Response) => {
    const startTime = Date.now();
    try {
        const { 
            jiraAccessToken, 
            hostUrl, 
            jiraEmail, 
            email = jiraEmail, // Fallback to jiraEmail if email is not provided
            jiraStoryId, 
            jiraProjectId
        } = req.body;
        
        // Get MongoDB projectId from headers
        const projectId = req.headers['project-id'] as string;
        const userId = req.body.userId;
        
        if (!jiraAccessToken || !hostUrl || !email || !jiraStoryId || !projectId || !userId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters. Required: jiraAccessToken, hostUrl, email/jiraEmail, jiraStoryId, userId, and project-id header'
            });
        }

        // Get AI configuration
        let aiConfig = await AIConfigModel.findOne({ projectId });
        
        // Create default config if not exists
        if (!aiConfig) {
            console.log('No AI config found, creating default');
            aiConfig = await AIConfigModel.create({
                projectId,
                userId,
                detailLevel: 'comprehensive',
                llmModel: 'gpt-4o',
                testCaseTypes: ['Functional', 'UI/UX'],
                aboutProject: '',
                autoReview: false,
                apiKeys: {
                    openai: process.env.OPENAI_API_KEY
                }
            });
        }

        const jiraService = new JiraService();
        await jiraService.initJiraClient(hostUrl, email, jiraAccessToken);
        
        // Get story details
        const story = await jiraService.getIssue(jiraStoryId);
        
        if (!story) {
            return res.status(404).json({
                success: false,
                message: 'Jira story not found'
            });
        }

        // Generate test cases using OpenAI
        const testCasesResponse = await generateTestCasesFromOpenAIForJiraStories(
            story.fields?.summary || '',
            story.fields?.description || ''
        );

        // Parse the response - handle both string and array cases
        let testCases = [];
        try {
            // Try to parse if it's a JSON string
            if (typeof testCasesResponse === 'string') {
                // Strip markdown code fences before parsing
                const cleanedResponse = stripMarkdownCodeFences(testCasesResponse);
                testCases = JSON.parse(cleanedResponse);
            } else {
                testCases = testCasesResponse;
            }

            // Ensure it's an array
            if (!Array.isArray(testCases)) {
                testCases = [testCases];
            }
            
            console.log(`Parsed ${testCases.length} test cases from OpenAI response`);
            console.log('First test case structure:', JSON.stringify(testCases[0], null, 2));
        } catch (error: unknown) {
    console.error('Error parsing test cases:', error);
    return res.status(500).json({
        success: false,
        message: 'Failed to parse test cases from AI response',
        error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
}

        // Save test cases to database
        console.log(`Attempting to save ${testCases.length} test cases for project ${projectId} with jiraStoryId ${jiraStoryId}`);
        
        // Get the max test case number to ensure proper sequencing
        const maxNumber = await getMaxTestCaseNumber(projectId);
        
        const savedTestCases = [];
        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];
            try {
                // Generate sequential IDs from the max number
                const testCaseId = `TC${(maxNumber + i + 1).toString().padStart(3, '0')}`;
                console.log(`Generated test case ID: ${testCaseId} for project ${projectId}`);
                // Ensure actualResult is properly initialized as an empty array for new test cases
                // Actual results are only filled in when tests are executed, so start with empty array
                const actualResult = Array.isArray(testCase.actualResult) 
                    ? (testCase.actualResult.length > 0 && testCase.actualResult.some((r: string) => r && r.trim() !== '') 
                        ? testCase.actualResult.filter((r: string) => r && r.trim() !== '') 
                        : []) // Empty array for new test cases
                    : [];
                
                // Ensure expectedResult is an array
                const expectedResult = Array.isArray(testCase.expectedResult)
                    ? testCase.expectedResult
                    : (testCase.expectedResult ? [testCase.expectedResult] : []);
                
                const newTestCase = new TestCaseModel({
                    testCaseId,
                    title: testCase.title || '',
                    description: testCase.description || '',
                    preCondition: testCase.preCondition || '',
                    steps: testCase.steps || [],
                    expectedResult: expectedResult,
                    actualResult: actualResult, // Initialize as empty array for new test cases
                    passFail: testCase.passFail || '',
                    priority: testCase.priority || 'medium',
                    typeOfTestCase: testCase.typeOfTestCase || 'Functional',
                    projectId: new Types.ObjectId(projectId),
                    jiraStoryId,
                    jiraStoryName: story.fields?.summary,
                    jiraProjectId: jiraProjectId,
                    sourceType: 'jira',
                    hostUrl,
                    jiraEmail: email,
                    status: 'ToDo', // Default status for new test cases
                    automationStatus: 'AUTOMATED', // AI-generated test cases are automated
                    isAssignedToSuites: false, // Not assigned to any suite initially
                    isAiGenerated: true, // Generated by AI from Jira story
                    createdBy: new Types.ObjectId(userId),
                    owner: new Types.ObjectId(userId),
                    tags: testCase.tags || [],
                    createdAt: new Date(),
                    updatedAt: new Date()
                });
                const saved = await newTestCase.save();
                savedTestCases.push(saved);
                console.log(`Successfully saved test case ${testCaseId} with _id: ${saved._id}`);
                console.log(`Test case ${testCaseId} - actualResult:`, JSON.stringify(saved.actualResult));
                console.log(`Test case ${testCaseId} - expectedResult:`, JSON.stringify(saved.expectedResult));
            } catch (error) {
                console.error('Error saving test case:', error);
                // Continue with other test cases even if one fails
            }
        }

        if (savedTestCases.length === 0) {
            console.error('No test cases were saved successfully');
            return res.status(500).json({
                success: false,
                message: 'Failed to save any test cases'
            });
        }

        console.log(`Successfully saved ${savedTestCases.length} test cases for project ${projectId} with jiraStoryId ${jiraStoryId}`);
        
        // Log generation history
        try {
            const processingTime = (Date.now() - startTime) / 1000; // in seconds
            await AIGenerationHistoryModel.create({
                projectId: new Types.ObjectId(projectId),
                userId: new Types.ObjectId(userId),
                generationType: 'jira',
                testCasesGenerated: savedTestCases.length,
                aiConfig: {
                    llmModel: aiConfig.llmModel,
                    detailLevel: aiConfig.detailLevel,
                    testCaseTypes: aiConfig.testCaseTypes,
                    autoReview: aiConfig.autoReview,
                    checkerModel: aiConfig.checkerModel
                },
                jiraStoryId: jiraStoryId.toString(),
                testCaseIds: savedTestCases.map(tc => tc._id),
                processingTime
            });
            console.log('Jira generation history logged');
        } catch (historyError: any) {
            console.error('Failed to log Jira generation history:', historyError.message);
            // Don't fail the request if history logging fails
        }
        
        // Populate test cases with full details
        const populatedTestCases = await TestCaseModel.find({
            _id: { $in: savedTestCases.map(tc => tc._id) }
        })
        .populate('createdBy', 'name email')
        .lean();
        
        console.log('Returning response with populated test cases:', populatedTestCases.length);
        
        // Ensure actualResult is always present as an array in the response
        const formattedTestCases = populatedTestCases.map((tc: any) => ({
            ...tc,
            actualResult: tc.actualResult || [], // Ensure actualResult is always an array
            expectedResult: tc.expectedResult || [], // Ensure expectedResult is always an array
        }));
        
        console.log('Sample test case in response:', JSON.stringify({
            _id: formattedTestCases[0]?._id,
            title: formattedTestCases[0]?.title,
            actualResult: formattedTestCases[0]?.actualResult,
            expectedResult: formattedTestCases[0]?.expectedResult
        }, null, 2));
        
        return res.status(200).json({
            success: true,
            message: `Successfully generated and saved ${savedTestCases.length} test cases`,
            count: savedTestCases.length,
            jiraStoryId: jiraStoryId,
            jiraStoryName: story.fields?.summary,
            projectId: projectId,
            data: formattedTestCases,
            TestCases: formattedTestCases // Frontend expects "TestCases" with capital T & C
        });

    } catch (error: any) {
        console.error('Error in generateTestCasesFromJiraStoryId:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to generate test cases from Jira story',
            error: error.message
        });
    }
};

interface UpdateTestCaseRequest {
    testCaseId: string;
    updates: {
        title?: string;
        description?: string;
        status?: string;
        // Add other updateable fields as needed
    };
}

export const updateJiraTestCases = async (req: Request, res: Response) => {
    try {
        const { testCaseId, updates }: UpdateTestCaseRequest = req.body;
        
        if (!testCaseId || !updates) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters: testCaseId and updates are required'
            });
        }

        const updatedTestCase = await TestCaseModel.findByIdAndUpdate(
            testCaseId,
            { $set: updates },
            { new: true }
        );

        if (!updatedTestCase) {
            return res.status(404).json({
                success: false,
                message: 'Test case not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: updatedTestCase
        });

    } catch (error: any) {
        console.error('Error in updateJiraTestCases:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to update test case',
            error: error.message
        });
    }
};

export const deleteJiraTestCase = async (req: Request, res: Response) => {
    try {
        const { testCaseId } = req.params;
        
        if (!testCaseId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameter: testCaseId'
            });
        }

        const deletedTestCase = await TestCaseModel.findByIdAndDelete(testCaseId);

        if (!deletedTestCase) {
            return res.status(404).json({
                success: false,
                message: 'Test case not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Test case deleted successfully'
        });

    } catch (error: any) {
        console.error('Error in deleteJiraTestCase:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to delete test case',
            error: error.message
        });
    }
};

interface GroupedTestCases {
    [jiraStoryId: string]: any[];
}

export const getTestCasesGroupedById = async (req: Request, res: Response) => {
    console.log('=== getTestCasesGroupedById called ===');
    console.log('URL params:', req.params);
    console.log('Headers:', { 'project-id': req.headers['project-id'] });
    console.log('Query params:', req.query);
    
    try {
        // Get projectId from params or headers
        const projectIdParam = req.params.projectId;
        const projectIdHeader = req.headers['project-id'] as string;
        const projectId = projectIdParam || projectIdHeader;
        
        // Get jiraStoryId from params if provided
        const { jiraStoryId } = req.params;
        
        console.log('Resolved parameters:', { projectId, jiraStoryId });
        
        if (!projectId && !jiraStoryId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameter: projectId or jiraStoryId'
            });
        }

        // Build query based on available parameters
        const query: any = {};
        if (projectId && Types.ObjectId.isValid(projectId)) {
            query.projectId = new Types.ObjectId(projectId);
        }
        if (jiraStoryId) {
            query.jiraStoryId = jiraStoryId;
        }
        
        console.log('Fetching test cases with query:', query);
        const testCases = await TestCaseModel.find(query);

        console.log(`Found ${testCases.length} test cases`);
        
        const groupedTestCases: GroupedTestCases = testCases.reduce((acc: any, testCase: any) => {
            const jiraStoryId = testCase.jiraStoryId || 'unassigned';
            if (!acc[jiraStoryId]) {
                acc[jiraStoryId] = [];
            }
            acc[jiraStoryId].push(testCase);
            return acc;
        }, {});

        return res.status(200).json({
            success: true,
            count: testCases.length,
            groupCount: Object.keys(groupedTestCases).length,
            data: groupedTestCases,
            TestCases: testCases, // Frontend expects "TestCases" with capital T & C
            testCases: testCases // Keep lowercase for backward compatibility
        });

    } catch (error: any) {
        console.error('Error in getTestCasesGroupedById:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch grouped test cases',
            error: error.message
        });
    }
};