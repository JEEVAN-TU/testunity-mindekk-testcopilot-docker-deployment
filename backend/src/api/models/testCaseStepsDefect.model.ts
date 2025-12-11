import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITestStepsDefect extends Document {
    TestCaseIdUnderTestRunId: Types.ObjectId;
    stepCaseId: Types.ObjectId; // Reference to the step case
    projectId: Types.ObjectId
    timeSpent?: string;
    title: string;
    actualResult: string;
    milestone: string;
    severity: 'blocker' | 'critical' | 'major' | 'minor' | 'low' | 'high' | 'medium';
    assignee: string;
    // assignee:  Types.ObjectId;
    status: 'passed' | 'failed' | 'blocked' | 'skipped' | 'invalid';
    createdAt?: Date;
    updatedAt?: Date;
}

const TestStepsDefectSchema: Schema<ITestStepsDefect> = new Schema(
    {
        TestCaseIdUnderTestRunId: { type: Schema.Types.ObjectId, ref: 'TestCaseUnderTestRun', required: true },
        projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
        stepCaseId: { type: Schema.Types.ObjectId, ref: 'TestCaseUnderTestRun', required: true },
        timeSpent: { type: String, default: '00:00:00' }, // HH:MM:SS
        title: { type: String, required: true },
        actualResult: { type: String, },
        milestone: { type: String, },
        status: {
            type: String,
            enum: ['passed', 'failed', 'blocked', 'skipped', 'invalid'],
            // required: true,
        },
        severity: {
            type: String,
            enum: ['blocker', 'critical', 'major', 'minor', 'low', 'high', 'medium'],
            // required: true,
        },
        assignee: { type: String },
        // assignee: {type: Schema.Types.ObjectId, ref: 'User'},
    },
    { timestamps: true }
);

export const TestStepsDefectModel = mongoose.model<ITestStepsDefect>('TestStepsDefect', TestStepsDefectSchema);