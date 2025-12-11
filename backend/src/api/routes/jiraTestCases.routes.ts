import express, { Request, Response, NextFunction, RequestHandler } from "express";
import {
    getJiraProjects,
    getJiraEpicsForProject,
    generateTestCasesFromJiraStoryId,
    updateJiraTestCases,
    deleteJiraTestCase,
    getTestCasesGroupedById
} from '../controllers/jiraTestCases/jiraTestCases.controller';
import { authenticateToken } from '../middleware/auth';

// Helper type for async request handlers
type AsyncRequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction
) => Promise<any>;

// Wrapper to handle async/await errors in Express
const asyncHandler = (fn: AsyncRequestHandler): RequestHandler => 
    (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };

const jiraRouter = express.Router();

// Add error handling middleware
jiraRouter.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] Jira API Request: ${req.method} ${req.originalUrl}`);
    next();
});

// Get Jira Projects
jiraRouter.post('/getJiraProjects', asyncHandler(async (req, res) => {
    try {
        await getJiraProjects(req, res);
    } catch (error) {
        console.error('Error in getJiraProjects:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while fetching Jira projects',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
}));

// Get Jira Epics for Project
jiraRouter.post('/getJiraEpicsForProject', asyncHandler(async (req, res) => {
    try {
        await getJiraEpicsForProject(req, res);
    } catch (error) {
        console.error('Error in getJiraEpicsForProject:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error while fetching Jira epics',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
}));

// Generate Test Cases from Jira Story ID
jiraRouter.post(
    '/generateTestCasesFromJiraStoryId',
    authenticateToken, 
    asyncHandler(async (req, res) => {
        try {
            await generateTestCasesFromJiraStoryId(req, res);
        } catch (error) {
            console.error('Error in generateTestCasesFromJiraStoryId:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error while generating test cases',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    })
);

// Update Jira Test Cases
jiraRouter.patch(
    '/updateJiraTestCases/:testCaseId',
    authenticateToken,
    asyncHandler(updateJiraTestCases)
);

// Delete Jira Test Case
jiraRouter.delete(
    '/deleteJiraTestCase/:testCaseId',
    authenticateToken,
    asyncHandler(deleteJiraTestCase)
);

// Get Test Cases Grouped by Jira Story ID
jiraRouter.get(
    '/getTestCasesGroupedById/:projectId',
    authenticateToken,
    asyncHandler(getTestCasesGroupedById)
);

// Alternative: Get Test Cases by Jira Story ID
jiraRouter.get(
    '/getTestCasesByJiraStoryId/:jiraStoryId',
    authenticateToken,
    asyncHandler(getTestCasesGroupedById)
);

export default jiraRouter;