import mongoose, { Schema, Document } from "mongoose";
import { IUser } from "./user.model";
import User from "./user.model";
export interface IJiraTestCase extends Document {
  testCaseId: string;
  title: string;
  preCondition: string;
  steps: string[];
  expectedResults: string[];
  actualResults: string[];
  passFail: string;
  status: 'draft' | 'active' | 'archived';
  tags: string[];
  createdBy: IUser['_id'];
  hostUrl: string;
  jiraEmail: string;
  jiraStoryId: string;
  jiraStoryName: string;
  jiraProjectId: string;
  jiraProjectName: string;
  jiraProjectKey?: string;
  jiraIssueId?: string;
  version: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: Date;
  updatedAt: Date;
  // Timestamps are automatically added by Mongoose
}

const JiraTestCaseSchema: Schema = new Schema(
  {
    testCaseId: { type: String, index: true },
    title: { 
      type: String, 
      required: [true, 'Title is required'],
      trim: true
    },
    preCondition: { 
      type: String, 
      default: '',
      trim: true 
    },
    steps: { 
      type: [String], 
      required: [true, 'Steps are required'],
      validate: {
        validator: (steps: string[]) => steps.length > 0,
        message: 'At least one step is required'
      }
    },
    expectedResults: { 
      type: [String], 
      required: [true, 'Expected results are required'],
      validate: {
        validator: (results: string[]) => results.length > 0,
        message: 'At least one expected result is required'
      }
    },
    actualResults: { 
      type: [String], 
      default: [] 
    },
    passFail: { 
      type: String, 
      enum: ['pass', 'fail', 'blocked', 'not_executed'],
      default: 'not_executed'
    },
    status: { 
      type: String, 
      enum: ['draft', 'active', 'archived'], 
      default: 'draft' 
    },
    tags: { 
      type: [String], 
      default: [] 
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Created by user is required'],
      validate: {
        validator: async function (userId: mongoose.Types.ObjectId) {
          const userExists = await User.exists({ _id: userId });
          return !!userExists;
        },
        message: "Invalid User ID. No user found with this ID."
      }
    },
    hostUrl: { 
      type: String, 
      required: [true, 'Host URL is required'],
      trim: true 
    },
    jiraEmail: { 
      type: String, 
      required: [true, 'Jira email is required'],
      trim: true,
      lowercase: true
    },
    jiraStoryId: { 
      type: String, 
      required: [true, 'Jira story ID is required'],
      trim: true
    },
    jiraStoryName: { 
      type: String, 
      required: [true, 'Jira story name is required'],
      trim: true
    },
    jiraProjectId: { 
      type: String, 
      required: [true, 'Jira project ID is required'],
      trim: true
    },
    jiraProjectName: { 
      type: String, 
      required: [true, 'Jira project name is required'],
      trim: true
    },
    jiraProjectKey: { 
      type: String, 
      trim: true 
    },
    jiraIssueId: { 
      type: String, 
      trim: true 
    },
    version: { 
      type: String,
      default: '1.0.0',
      trim: true
    },
    priority: { 
      type: String, 
      enum: ['low', 'medium', 'high'], 
      default: 'medium' 
    }
  },
  { 
    timestamps: true,
    toJSON: { 
      virtuals: true,
      transform: function(doc, ret) {
        // Create a new object with the correct type
        const result: any = { ...ret };
        
        // Add id field and remove _id
        if (result._id) {
          result.id = result._id.toString();
          delete result._id;
        }
        
        // Remove __v if it exists
        if ('__v' in result) {
          delete result.__v;
        }
        
        return result as Omit<typeof ret, '_id' | '__v'> & { id: string };
      }
    },
    toObject: { 
      virtuals: true 
    }
  }
);

// Add text index for search functionality
JiraTestCaseSchema.index({
  title: 'text',
  'steps': 'text',
  'expectedResults': 'text',
  'tags': 'text'
}, {
  weights: {
    title: 10,
    'steps': 5,
    'expectedResults': 3,
    'tags': 2
  },
  name: 'test_case_search_index'
});

// Index for frequently queried fields
JiraTestCaseSchema.index({ testCaseId: 1 });
JiraTestCaseSchema.index({ jiraStoryId: 1 });
JiraTestCaseSchema.index({ jiraProjectId: 1 });
JiraTestCaseSchema.index({ createdBy: 1 });
JiraTestCaseSchema.index({ status: 1 });
JiraTestCaseSchema.index({ priority: 1 });

// Virtual for test case URL
JiraTestCaseSchema.virtual('testCaseUrl').get(function(this: IJiraTestCase) {
  return `/test-cases/${this._id}`;
});

// Create and export the model
const JiraTestCase = mongoose.model<IJiraTestCase>('JiraTestCase', JiraTestCaseSchema);
export default JiraTestCase;