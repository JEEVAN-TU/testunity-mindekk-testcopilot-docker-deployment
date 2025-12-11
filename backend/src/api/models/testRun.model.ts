import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from "./user.model"; // Import your User interface
import User from "./user.model";
import TestPlanModel from "./testPlan.model";
import { TestSuiteModel } from './testSuits.model';
import { TestCaseModel } from './testCases.model';
import { ProjectModel } from "./project.model";

export interface ITestRun extends Document {
    testRunId: string;
    title: string;
    testPlanId?: mongoose.Types.ObjectId | null;
    projectId: mongoose.Types.ObjectId;
    configurations: string[];
    description?: string;
    assignedTo: IUser['_id'];
    // state: String[];
    state: 'active' | 'new' | 'closed' | 'completed'; // ✅ Correct
    status: String[];
    tags: string[];
    bugTrackingTool: string;
    progress: number;
    createdBy: IUser['_id']
    testSuites: any;
    includedTestCases: any;
    typeOfRun: string[];
    autoComplete: boolean;
    allowUpdatesInClosedRun: boolean;
    updatedAt: Date;
    createdAt: Date;
}

const TestRunSchema: Schema = new Schema(
    {
        testRunId: { type: String, required: true },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        testPlanId:
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'TestPlan',
            validate: {
                validator: async function (userId: mongoose.Types.ObjectId) {
                    // Skip validation if value is null/undefined (optional field)
                    if (!userId) return true;
                    const testPlan = await TestPlanModel.exists({ _id: userId });
                    return !!testPlan;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid test plan id."
            }
        },
        projectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Project',
            // required: true,
            validate: {
                validator: async function (projectId: mongoose.Types.ObjectId) {
                    const projectExists = await ProjectModel.exists({ _id: projectId });
                    return !!projectExists;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid project ID. No project found with this id."
            }
        },
        testSuites: [
            {
                suiteId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'TestSuite',
                },
                testCases: [
                    {
                        testCaseId: {
                            type: mongoose.Schema.Types.ObjectId,
                            ref: 'TestCases',
                            // required: true,
                        },
                        status: {
                            type: String,
                            enum: ['passed', 'failed', 'blocked', 'retest', 'skipped', 'reOpened', 'untested', 'new'],
                            default: 'new',
                        },
                    },
                ],
            }
        ],
        createdBy:
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            validate: {
                validator: async function (userId: mongoose.Types.ObjectId) {
                    const userExists = await User.exists({ _id: userId });
                    return !!userExists;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid User ID. No user found with this ID."
            }
        },
        progress: {
            type: Number,
        },
        configurations: {
            type: [String],
            default: [],
        },
        description: {
            type: String,
            maxlength: 100,
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            validate: {
                validator: async function (userId: mongoose.Types.ObjectId) {
                    const userExists = await User.exists({ _id: userId });
                    return !!userExists;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid User ID. No user found with this ID."
            }
        },
        typeOfRun: {
            type: [String],
            default: [],
        },
        state: {
            type: String,
            enum: ['active', 'new', 'closed', 'completed'],
            default: 'new',
        },
        status: {
            type: String,
            enum: ['passed', 'failed', 'blocked', 'retest', 'skipped', 'reOpened', 'untested', 'new'],
            default: 'New',
        },
        tags: {
            type: [String],
            default: [],
        },
        bugTrackingTool: {
            type: String,
            default: '',
        },
        autoComplete: {
            type: Boolean,
            default: false
        },
        allowUpdatesInClosedRun: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    },
);

// Virtual for detailed test cases
TestRunSchema.virtual('detailedTestCases', {
    ref: 'TestCase',
    localField: 'includedTestCases',
    foreignField: '_id',
    justOne: false
});

// Add indexes for status, tags, testSuites.suiteId, and projectId
TestRunSchema.index({ status: 1 });
TestRunSchema.index({ tags: 1 });
TestRunSchema.index({ 'testSuites.suiteId': 1 });
TestRunSchema.index({ projectId: 1 });

const TestRunModel = mongoose.model<ITestRun>('TestRun', TestRunSchema);

export default TestRunModel;