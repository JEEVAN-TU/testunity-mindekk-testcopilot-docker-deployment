// import mongoose from 'mongoose';
// import { Worker } from 'bullmq';
// import { redisConnection } from '../queues/testCase.queue';
// import { TestCaseModel } from '../../models/testCases.model';
// import { generateNextTestCaseIds } from '../../services/testCases.service';

// mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://pre-prod-admin:ZdVcUv1sHJByewOz@testbuddy-pre-prod.4qwzr8t.mongodb.net/tbcopilotdev?retryWrites=true&w=majority')
//   .then(() => console.log('✅ Worker connected to MongoDB'))
//   .catch(err => {
//     console.error('❌ MongoDB connection error:', err);
//     process.exit(1);
//   });


// const worker = new Worker('test-case-import', async job => {
//     const { testCases, userId, projectId } = job.data;

//     if (!Array.isArray(testCases) || !projectId || !userId) {
//         throw new Error('Invalid job data');
//     }

//     const testCaseIds = await generateNextTestCaseIds(projectId, testCases.length);

//     const testCasesToInsert = testCases.map((tc: any, index: number) => {
//         const steps = (tc.steps || []).map((step: any) => ({
//             stepDescription: step.stepDescription,
//             expectedResult: step.expected, // <-- fix here
//         }));

//         return {
//             testCaseId: testCaseIds[index],
//             title: tc.title,
//             description: tc.description,
//             preCondition: tc.preCondition,
//             steps,
//             expectedResult: tc.expectedResult,
//             actualResult: tc.actualResult,
//             typeOfTestCase: tc.typeOfTestCase,
//             status: tc.status,
//             sourceType: tc.sourceType,
//             isAiGenerated: false,
//             priority: tc.priority,
//             createdBy: new mongoose.Types.ObjectId(userId),
//             projectId: new mongoose.Types.ObjectId(projectId)
//         };
//     });

//     await TestCaseModel.insertMany(testCasesToInsert, { ordered: false });

//     console.log(`✅ Imported ${testCasesToInsert.length} test cases for project ${projectId}`);
// }, { connection: redisConnection });

// worker.on('completed', job => {
//     console.log(`🎉 Job ${job.id} completed`);
// });

// worker.on('failed', (job, err) => {
//     console.error(`❌ Job ${job?.id} failed: ${err.message}`);
// });
