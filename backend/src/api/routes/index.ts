import express from 'express';
import userRoutes from './user.routes';
import figmaRouter from './figmaTestCases.routes';
import jiraRouter from './jiraTestCases.routes';
import screenshotRouter from './screenshotTestCases.routes';
import textRouter from './textTestCases.routes';
import aiConfigRouter from './aiConfig.routes';
import aiGenerationHistoryRouter from './aiGenerationHistory.routes';
import testPlanRouter from './testPlan.router';
import testRunRouter from './testRun.routes'
import testSuitsRouter from './testSuits.routes'
import testCasesRouter from './testCases.routes'
import projectsRouter from './projects.routes';
import testCaseUnderTestRunRouter from './TestCaseUnderTestRun.routes';
import websiteUserDetailsRouter from './websiteUserDetails.routes';
import userNotificationRouter from './userNotification.routes';
import subscriptionRouter from './Subscription.routes';
import dashboard from './dasboard.routes';
import aiTestCasesRouter from './aiTestCases.routes';

const router = express.Router();

// API v1 routes
const v1Router = express.Router();
v1Router.use('/user', userRoutes);
v1Router.use('/figma', figmaRouter);
v1Router.use('/jira', jiraRouter);
v1Router.use('/screenshot', screenshotRouter);
v1Router.use('/text', textRouter);
// Register AI config routes directly under /v1 to match frontend pattern
v1Router.use('/', aiConfigRouter); // This allows /project/:projectId/ai-configuration to work
v1Router.use('/aiConfig', aiConfigRouter); // Legacy support
v1Router.use('/ai-history', aiGenerationHistoryRouter); // AI generation history
v1Router.use('/testPlan', testPlanRouter);
v1Router.use('/testRun', testRunRouter);
v1Router.use('/testSuits', testSuitsRouter);
v1Router.use('/testCases', testCasesRouter);
v1Router.use('/projects', projectsRouter);
v1Router.use('/testCaseUnderTestRunRouter', testCaseUnderTestRunRouter);
v1Router.use('/websiteUserDetailsRouter', websiteUserDetailsRouter);
v1Router.use('/userNotification', userNotificationRouter);
v1Router.use('/subscription', subscriptionRouter);
v1Router.use('/dashboard', dashboard);
v1Router.use("/ai/test-cases", aiTestCasesRouter);

// Mount v1 routes under /api/v1
router.use('/v1', v1Router);

// Legacy route support (without version)
router.use(userRoutes);
router.use(figmaRouter);
router.use(jiraRouter);
router.use(screenshotRouter);
router.use(textRouter);
router.use(aiConfigRouter);
router.use(testPlanRouter);
router.use(testRunRouter);
router.use(testSuitsRouter);
router.use(testCasesRouter);
router.use(projectsRouter);
router.use(testCaseUnderTestRunRouter);
router.use(websiteUserDetailsRouter);
router.use(userNotificationRouter);
router.use(subscriptionRouter);
router.use(dashboard);

export default router;