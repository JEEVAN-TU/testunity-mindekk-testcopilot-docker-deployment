import mongoose, { Schema, Document } from "mongoose";
import { IUser } from "./user.model"; // Import your User interface
import User from "./user.model";
import { ProjectModel } from "./project.model";

export interface ITestPlanModel extends Document {
  _id: mongoose.Types.ObjectId;
  testPlanId: string;
  title: string;
  description: string;
  endDate: Date;
  startDate: Date;
  attachments: string[];
  status: 'inActive' | 'active' | 'archived' | 'completed';
  tags: string[];
  createdBy: IUser['_id']; // Reference to the User who created this
  progress: string;
  projectId: mongoose.Types.ObjectId;
}
const TestPlanSchema: Schema = new Schema(
  {
    testPlanId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String },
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
      },
      index: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    progress: { type: String },
    status: {
      type: String,
      default: 'inActive',
      enum: ['inActive', 'active', 'archived', 'completed']
    },
    tags: { type: [String], default: [] },
    attachments: { type: [String] },
    createdBy: {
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
  },
  { timestamps: true }
);

// Create Model
const TestPlanModel = mongoose.model<ITestPlanModel>("TestPlan", TestPlanSchema);

export default TestPlanModel;