import mongoose, { Schema, Document, Types } from "mongoose";
// import { TestSuiteModel } from "./testSuits.model";
import User from "./user.model";
import { ProjectModel } from "./project.model";

const AttachmentSchema: Schema = new Schema<ITestAttachment>({
  fileName: { type: String, required: true },
  fileUrl: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now },
});
export interface ITestAttachment {
  fileName: string;
  fileUrl: string;
  uploadedAt?: Date;
}

export interface ITestCase extends Document {
  testCaseId: string;
  title: string;
  description?: string;
  status:
    | "passed"
    | "failed"
    | "skipped"
    | "pending"
    | "blocked"
    | "retest"
    | "untested"
    | "ToDo";
  state: string;
  automationStatus:
    | "NOT_AUTOMATED"
    | "IN_PROGRESS"
    | "AUTOMATED"
    | "NEEDS_UPDATE"
    | "BLOCKED"
    | "DEPRECATED"
    | "MANUAL_ONLY";
  priority: "medium" | "high" | "low";
  testSuiteId: mongoose.Types.ObjectId;
  assignedTo: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  projectId: mongoose.Types.ObjectId;
  typeOfTestCase: string;
  preCondition: string;
  steps: Types.DocumentArray<ITestStep & mongoose.Document>;
  expectedResult: string[];
  passFail: string;
  actualResult: string[];
  isAiGenerated: {
    type: boolean;
  };
  isAssignedToSuites: {
    type: boolean;
  };
  sourceType?:
    | "figma"
    | "jira"
    | "screenshot"
    | "manual"
    | "text"
    | "xlsx"
    | "xls"
    | "csv";

  // New: Figma-specific fields
  figmaUrl?: string;
  figmaFrameId?: string;
  figmaFileKey?: string;
  figmaFileName?: string;
  lastAccessedAt?: Date;

  // New: Jira-specific fields
  hostUrl?: string;
  jiraEmail?: string;
  jiraStoryId?: string;
  jiraStoryName?: string;
  jiraProjectId?: string;
  jiraProjectName?: string;

  // New: Screenshot-specific fields
  screenshotUrl?: string;

  attachments?: ITestAttachment[];
  milestone: string;
  tags: string[];

  createdAt: Date;
  updatedAt: Date;
}

export interface ITestStep {
  stepNumber: number;
  stepDescription: string;
  action: string;
  stepStatus: "passed" | "failed" | "blocked" | "skipped" | "invalid" | "toDo";
  expectedResult: string;
  actualResult: string;
  defect?: {
    title: string;
    actualResult: string;
    milestone: string;
    severity: "blocker" | "critical" | "major" | "minor";
    timeSpent?: string;
    assignee: string;
  };
}

const TestStepSchema: Schema = new Schema<ITestStep>({
  stepNumber: { type: Number },
  stepDescription: { type: String },
  // action: { type: String },
  expectedResult: { type: String, default: "" },
  actualResult: { type: String, default: "" },
  stepStatus: {
    type: String,
    enum: ["passed", "failed", "blocked", "skipped", "invalid", "toDo"],
    default: "toDo",
  },
  defect: {
    title: { type: String },
    actualResult: { type: String },
    milestone: { type: String },
    severity: {
      type: String,
      enum: ["blocker", "critical", "major", "minor"],
    },
    timeSpent: { type: String },
    assignee: { type: String },
  },
});

const TestCaseSchema = new Schema<ITestCase>(
  {
    testCaseId: { type: String, required: true },
    title: { type: String },
    preCondition: { type: String },
    steps: [TestStepSchema],
    expectedResult: { type: [String] },
    actualResult: { type: [String] },
    passFail: { type: String },
    description: { type: String },
    projectId: {
      type: Schema.Types.Mixed,
      ref: "Project",
      //   required: true,
      validate: {
        validator: async function (projectId: mongoose.Types.ObjectId) {
          const projectExists = await ProjectModel.exists({ _id: projectId });
          return !!projectExists; // Ensures only valid User IDs are allowed
        },
        message: "Invalid project ID. No project found with this id.",
      },
    },
    isAiGenerated: {
      type: Boolean,
    },
    isAssignedToSuites: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: ["medium", "high", "low"],
      default: "low",
    },
    state: {
      type: String,
    },
    automationStatus: {
      type: String,
      enum: [
        "NOT_AUTOMATED",
        "IN_PROGRESS",
        "AUTOMATED",
        "NEEDS_UPDATE",
        "BLOCKED",
        "DEPRECATED",
        "MANUAL_ONLY",
      ],
      default: "NOT_AUTOMATED",
    },
    testSuiteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TestSuite",
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      validate: {
        validator: async function (userId: mongoose.Types.ObjectId) {
          if (!userId) return true; // Allow null/undefined
          const userExists = await User.exists({ _id: userId });
          return !!userExists; // Ensures only valid User IDs are allowed
        },
        message: "Invalid User ID. No user found with this ID.",
      },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      validate: {
        validator: async function (userId: mongoose.Types.ObjectId) {
          if (!userId) return true;
          const userExists = await User.exists({ _id: userId });
          return !!userExists;
        },
        message: "Invalid Owner ID. No user found with this ID.",
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      validate: {
        validator: async function (userId: mongoose.Types.ObjectId) {
          const userExists = await User.exists({ _id: userId });
          return !!userExists;
        },
        message: "Invalid User ID. No user found with this ID.",
      },
    },
    typeOfTestCase: {
      type: String,
      required: false,
    },
    status: {
      type: String,
      enum: [
        "passed",
        "failed",
        "blocked",
        "retest",
        "skipped",
        "untested",
        "inProgress",
        "ToDo",
        "toDo",
      ],
      default: "ToDo",
    },
    sourceType: {
      type: String,
      enum: ["figma", "jira", "screenshot", "manual", "text", "xlsx", "xls", "csv"],
    },
    figmaUrl: { type: String },
    figmaFrameId: { type: String },
    figmaFileKey: { type: String },
    figmaFileName: { type: String },
    lastAccessedAt: { type: Date },
    // Jira-specific
    hostUrl: { type: String },
    jiraEmail: { type: String },
    jiraStoryId: { type: String },
    jiraStoryName: { type: String },
    jiraProjectId: { type: String },
    jiraProjectName: { type: String },

    // Screenshot-specific
    screenshotUrl: { type: String },

    attachments: [AttachmentSchema],
    milestone: { type: String },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Add indexes for frequently queried fields
TestCaseSchema.index({ testCaseId: 1 });
TestCaseSchema.index({ testSuiteId: 1 });
TestCaseSchema.index({ createdBy: 1 });
TestCaseSchema.index({ typeOfTestCase: 1 });
TestCaseSchema.index({ status: 1 });

// Virtual for test run assignments
TestCaseSchema.virtual("testRunAssignments", {
  ref: "TestRun",
  localField: "_id",
  foreignField: "includedTestCases",
  justOne: false,
});

export const TestCaseModel = mongoose.model<ITestCase>(
  "TestCases",
  TestCaseSchema
);

// typeOfTestCase: {
//     type: String,
//     enum: [
//         "FUNCTIONAL",
//         "NON_FUNCTIONAL",
//         "POSITIVE",
//         "NEGATIVE",
//         "BOUNDARY_VALUE",
//         "INTEGRATION",
//         "REGRESSION",
//         "SMOKE",
//         "SANITY",
//         "UI",
//         "API",
//         "DATABASE",
//         "SECURITY",
//         "PERFORMANCE",
//         "USABILITY",
//         "COMPATIBILITY",
//         "ACCESSIBILITY",
//         "EXPLORATORY",
//         "AD_HOC"
//     ],
// },
// typeOfTestCase: 'FUNCTIONAL' | 'NON_FUNCTIONAL' | 'POSITIVE' | 'NEGATIVE' | "BOUNDARY_VALUE" | "BOUNDARY_VALUE" | "INTEGRATION" | "ACCESSIBILITY" | "AD_HOC" |
// "REGRESSION" | "SMOKE" | "SANITY" | "UI" | "API" | "DATABASE" | "SECURITY" | "PERFORMANCE" | "USABILITY" | "COMPATIBILITY" | "EXPLORATORY";
//     typeOfTestCase:
//   | 'functional'
//   | 'non_functional'
//   | 'positive'
//   | 'negative'
//   | 'boundary_value'
//   | 'integration'
//   | 'accessibility'
//   | 'ad_hoc'
//   | 'regression'
//   | 'smoke'
//   | 'sanity'
//   | 'ui'
//   | 'api'
//   | 'database'
//   | 'security'
//   | 'performance'
//   | 'usability'
//   | 'compatibility'
//   | 'exploratory';

//                   "functional",
//   "non_functional",
//   "positive",
//   "negative",
//   "boundary_value",
//   "integration",
//   "regression",
//   "smoke",
//   "sanity",
//   "ui",
//   "api",
//   "database",
//   "security",
//   "performance",
//   "usability",
//   "compatibility",
//   "accessibility",
//   "exploratory",
//   "ad_hoc"
