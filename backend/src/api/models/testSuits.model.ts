import mongoose, { Schema, Document } from 'mongoose';
import testRunModel from './testRun.model';
import { ProjectModel } from "./project.model";

export interface ITestSuite extends Document {
  title: string;
  totalCases: number;
  executedCases: number;
  testRunId: mongoose.Types.ObjectId;
  testCases: mongoose.Types.ObjectId[];
  projectId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TestSuiteSchema = new Schema<ITestSuite>(
  {
    testRunId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestRun',
      // required: true,
      validate: {
        validator: async function (userId: mongoose.Types.ObjectId) {
          const testPlan = await testRunModel.exists({ _id: userId });
          return !!testPlan;
        },
        message: "Invalid test run id."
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
    title: { type: String, required: true },
    totalCases: { type: Number, default: 0 },
    executedCases: { type: Number, default: 0 },
    testCases: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestCases'
    }],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Add indexes for testRunId and projectId
TestSuiteSchema.index({ testRunId: 1 });
TestSuiteSchema.index({ projectId: 1 });

// Virtual for test run assignments
TestSuiteSchema.virtual('testRunAssignments', {
  ref: 'TestRun',
  localField: '_id',
  foreignField: 'testSuites',
  justOne: false
});

TestSuiteSchema.virtual('testCase', {
  ref: 'TestCases',
  localField: '_id',
  foreignField: 'testSuiteId',
});

TestSuiteSchema.set('toObject', { virtuals: true });
TestSuiteSchema.set('toJSON', { virtuals: true });

export const TestSuiteModel = mongoose.model<ITestSuite>('TestSuite', TestSuiteSchema);
