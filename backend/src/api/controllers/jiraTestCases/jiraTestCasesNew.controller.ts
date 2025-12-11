import { Request, Response } from 'express';
import { JiraService } from '../../../api/services/jiraTestCases.service';
import { TestCaseModel } from "../../models/testCases.model";
import { Types } from 'mongoose';
import ConnectionHistoryModel from "../../models/ConnectionHistorySchema";
import { getMaxTestCaseNumber } from "../../services/testCases.service";
import { generateTestCasesFromOpenAIForJiraStories } from '../../utils/openApi';

export const getJiraProjects = async (req: Request, res: Response) => {
    console.log("Jira API hit with data:", {
        hostUrl: req.body.hostUrl,
        email: req.body.email,
        hasToken: !!req.body.jiraAccessToken
    });

    try {
        const { jiraAccessToken, hostUrl, email, userId } = req.body;
        const projectId = req.headers['project-id'] as string;
        
        console.log('Request body:', { 
            jiraAccessToken: jiraAccessToken ? '***' + jiraAccessToken.slice(-4) : 'missing',
            hostUrl: hostUrl || 'missing',
            email: email || 'missing',
            userId: userId || 'missing',
            projectId: projectId || 'missing'
        });

        if (!jiraAccessToken || !hostUrl || !email) {
            const errorMessage = 'Missing required parameters: ' + 
                (!jiraAccessToken ? 'jiraAccessToken, ' : '') +
                (!hostUrl ? 'hostUrl, ' : '') +
                (!email ? 'email' : '');
                
            console.error('Validation error:', errorMessage);
            return res.status(400).json({
                success: false,
                message: errorMessage.endsWith(', ') ? errorMessage.slice(0, -2) : errorMessage
            });
        }

        const normalizedHostUrl = hostUrl.endsWith('/') ? hostUrl.slice(0, -1) : hostUrl;
        console.log('Normalized host URL:', normalizedHostUrl);

        try {
            const jiraService = new JiraService();
            console.log('Initializing Jira client...');
            await jiraService.initJiraClient(normalizedHostUrl, email, jiraAccessToken);
            
            console.log('Fetching Jira projects...');
            const projects = await jiraService.getProjects();
            
            console.log(`Found ${projects?.length || 0} projects`);
            
            if (!projects || projects.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'No accessible Jira projects found. Verify your credentials and ensure your Jira user has project access.'
                });
            }

            if (projectId) {
                try {
                    const isHostUrlPresent = await ConnectionHistoryModel.find({ 
                        jiraHostUrl: normalizedHostUrl, 
                        projectId 
                    });
                    
                    if (!isHostUrlPresent || isHostUrlPresent.length === 0) {
                        console.log('Creating new connection history record...');
                        await ConnectionHistoryModel.create({
                            userId,
                            projectId,
                            connectionType: 'jira',
                            jiraEmail: email,
                            jiraApiToken: jiraAccessToken,
                            jiraHostUrl: normalizedHostUrl,
                        });
                        console.log('Connection history record created');
                    }
                } catch (dbError: any) {
                    console.error('Error saving connection history:', dbError);
                    // Don't fail the request if we can't save the connection history
                }
            }

            return res.status(200).json({
                success: true,
                data: { projects }
            });

        } catch (jiraError: any) {
            console.error('Jira API error details:', {
                message: jiraError.message,
                status: jiraError.status,
                response: jiraError.response?.data,
                stack: jiraError.stack
            });
            
            let errorMessage = 'Failed to fetch Jira projects';
            if (jiraError.response?.data?.message) {
                errorMessage += `: ${jiraError.response.data.message}`;
            } else if (jiraError.message) {
                errorMessage += `: ${jiraError.message}`;
            }
            
            return res.status(jiraError.status || 500).json({
                success: false,
                message: errorMessage,
                error: jiraError.message
            });
        }

    } catch (error: any) {
        console.error('Unexpected error in getJiraProjects:', {
            message: error.message,
            stack: error.stack,
            error: error
        });
        
        return res.status(500).json({
            success: false,
            message: 'An unexpected error occurred while fetching Jira projects',
            error: error.message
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
                message: 'Missing required parameters: jiraAccessToken, hostUrl, email, and projectId are all required'
            });
        }

        const jiraService = new JiraService();
        await jiraService.initJiraClient(normalizedHostUrl, email, jiraAccessToken);
        
        // Get epics using the getEpics method
        const epics = await jiraService.getEpics(projectId);
        
        return res.status(200).json({
            success: true,
            data: { epics }
        });

    } catch (error: any) {
        console.error('Error in getJiraEpicsForProject:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch Jira epics',
            error: error.message
        });
    }
};

export const generateTestCasesFromJiraStoryId = async (req: Request, res: Response) => {
    try {
        const { jiraAccessToken, hostUrl, email, jiraStoryId, projectId } = req.body;
        
        if (!jiraAccessToken || !hostUrl || !email || !jiraStoryId || !projectId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters: jiraAccessToken, hostUrl, email, jiraStoryId, and projectId are all required'
            });
        }

        const jiraService = new JiraService();
        const normalizedHostUrl = hostUrl.endsWith('/') ? hostUrl.slice(0, -1) : hostUrl;
        await jiraService.initJiraClient(normalizedHostUrl, email, jiraAccessToken);
        
        // Get the Jira story details
        const story = await jiraService.getIssue(jiraStoryId);
        
        if (!story) {
            return res.status(404).json({
                success: false,
                message: 'Jira story not found'
            });
        }

        // Extract summary and description from the story
        const summary = story.fields?.summary || '';
        const description = story.fields?.description || '';

        // Generate test cases using OpenAI
        const testCases = await generateTestCasesFromOpenAIForJiraStories(summary, description);
        
        // Save test cases to the database
        const savedTestCases = [];
        
        // Get the max test case number to ensure proper sequencing
        const maxNumber = await getMaxTestCaseNumber(projectId);

        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];
            // Get the user ID from the request or use a default value
            const userId = (req as any).user?.id || new Types.ObjectId();
            
            // Generate sequential IDs from the max number
            const testCaseId = `TC${(maxNumber + i + 1).toString().padStart(3, '0')}`;
            
            const newTestCase = new TestCaseModel({
                ...testCase,
                projectId,
                jiraStoryId,
                createdBy: userId,
                owner: userId,
                tags: testCase.tags || [],
                sourceType: 'jira',
                isAiGenerated: true,
                testCaseId
            });
            await newTestCase.save();
            savedTestCases.push(newTestCase);
        }

        return res.status(200).json({
            success: true,
            data: { testCases: savedTestCases }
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
    };
}

export const updateJiraTestCases = async (req: Request, res: Response) => {
    try {
        const { testCaseId, updates } = req.body as UpdateTestCaseRequest;
        
        if (!testCaseId || !updates) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters: testCaseId and updates are required'
            });
        }

        const testCase = await TestCaseModel.findById(testCaseId);
        
        if (!testCase) {
            return res.status(404).json({
                success: false,
                message: 'Test case not found'
            });
        }

        Object.assign(testCase, updates);
        await testCase.save();

        return res.status(200).json({
            success: true,
            data: { testCase }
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

        const testCase = await TestCaseModel.findByIdAndDelete(testCaseId);
        
        if (!testCase) {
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
    try {
        const { projectId } = req.params;
        
        if (!projectId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameter: projectId'
            });
        }

        const testCases = await TestCaseModel.find({ projectId });
        const groupedTestCases: GroupedTestCases = {};

        for (const testCase of testCases) {
            // Ensure jiraStoryId is defined before using it as a key
            const jiraStoryId = testCase.jiraStoryId?.toString() || 'unassigned';
            
            if (!groupedTestCases[jiraStoryId]) {
                groupedTestCases[jiraStoryId] = [];
            }
            groupedTestCases[jiraStoryId].push(testCase);
        }

        return res.status(200).json({
            success: true,
            data: { testCases: groupedTestCases }
        });

    } catch (error: any) {
        console.error('Error in getTestCasesGroupedById:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch test cases',
            error: error.message
        });
    }
};

// Export all functions as a default export
export default {
    getJiraProjects,
    getJiraEpicsForProject,
    generateTestCasesFromJiraStoryId,
    updateJiraTestCases,
    deleteJiraTestCase,
    getTestCasesGroupedById
};
