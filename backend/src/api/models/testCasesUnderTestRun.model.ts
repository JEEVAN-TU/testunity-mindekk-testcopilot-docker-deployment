import mongoose, { Schema, Document, Types } from 'mongoose';
import { ProjectModel } from "./project.model";

export interface ITestStepDetails {
  stepId: mongoose.Schema.Types.ObjectId;
  stepStatus: 'passed' | 'failed' | 'blocked' | 'skipped' | 'invalid';
  defectId: mongoose.Schema.Types.ObjectId;
}

const TestStepDetailSchema: Schema = new Schema<ITestStepDetails>({
  stepId: { type: mongoose.Schema.Types.ObjectId, required: true },
  stepStatus: {
    type: String,
    enum: ['passed', 'failed', 'blocked', 'skipped', 'invalid'],
    required: true,
  },
  defectId: { type: mongoose.Schema.Types.ObjectId },
});

export interface ITestCase extends Document {
  defectId: string;
  testCaseId: string;
  globalTestCaseId: mongoose.Schema.Types.ObjectId;
  testRunModelId: mongoose.Schema.Types.ObjectId;
  testPlanId: mongoose.Schema.Types.ObjectId;
  testSuiteId: mongoose.Schema.Types.ObjectId;
  title: string;
  description: string;
  status: 'passed' | 'failed' | 'skipped' | 'pending' | 'blocked' | 'retest' | 'untested' | 'toDo' | 'inProgress';
  priority: 'medium' | 'high' | 'low';
  typeOfTestCase: string,
  testAutomationStatus: boolean;
  tags: string[];
  owner: mongoose.Schema.Types.ObjectId;
  assignedTo: mongoose.Schema.Types.ObjectId;
  projectId: mongoose.Schema.Types.ObjectId;
  preConditions: string;
  testStepsDetails: Types.DocumentArray<ITestStepDetails & mongoose.Document>;
  expectedResult: string;
  actualResultSummary?: string;
  attachedFiles: {
    name: string;
    url: string;
  }[];
}

const TestCaseUnderTestRunSchema: Schema = new Schema<ITestCase>(
  {
    testCaseId: { type: String, required: true },
    globalTestCaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestCases', required: true } as any,
    testRunModelId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestRun', required: true },
    testPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'TestPlan' },
    testSuiteId: { type: mongoose.Schema.Types.ObjectId },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      validate: {
        validator: async function (projectId: mongoose.Types.ObjectId) {
          const projectExists = await ProjectModel.exists({ _id: projectId });
          return !!projectExists;
        },
        message: "Invalid project ID. No project found with this id."
      }
    },
    title: { type: String },
    description: { type: String },
    status: { 
      type: String, 
      enum: ['passed', 'failed', 'blocked', 'skipped', 'pending', 'blocked', 'retest', 'untested', 'toDo', 'inProgress'], 
      default: 'untested' 
    },
    priority: { type: String, enum: ['high', 'medium', 'low'] },
    typeOfTestCase: { type: String },
    testAutomationStatus: { type: Boolean, default: false },
    tags: [{ type: String }],
    owner: { type: mongoose.Schema.Types.ObjectId },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    preConditions: { type: String },
    testStepsDetails: [TestStepDetailSchema],
    expectedResult: { type: String },
    actualResultSummary: { type: String },
    attachedFiles: [{
      name: String,
      url: String
    }],
  },
  { timestamps: true }
);

// Create compound index for faster lookups
TestCaseUnderTestRunSchema.index({ globalTestCaseId: 1, testRunModelId: 1 }, { unique: true });

export const TestCaseUnderTestRunSchemaModel = mongoose.model<ITestCase>('TestCaseUnderTestRun', TestCaseUnderTestRunSchema);
