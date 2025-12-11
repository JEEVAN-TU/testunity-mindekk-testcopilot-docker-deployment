import mongoose, { Schema, Document } from "mongoose";
import { IUser } from "./user.model"; // Import your User interface
import User from "./user.model";

// Define the interface for FigmaTestCase
export interface IFigmaTestCase extends Document {
  testCaseId: string;
  title: string;
  preCondition: string;
  steps: string[];
  expectedResults: string[];
  passFail: string;
  status: 'draft' | 'active' | 'archived';
  tags: string[];
  createdBy: IUser['_id']; // Reference to the User who created this
  figmaUrl: string; // Optional URL to the Figma design
  figmaFrameId?: string; // Optional Figma node ID
  createdAt: Date;
  updatedAt: Date;
}

// Create Schema
const FigmaTestCaseSchema: Schema = new Schema(
  {
    testCaseId: { type: String },
    title: { type: String, required: true },
    preCondition: { type: String, required: true },
    steps: { type: [String], required: true },
    expectedResult: { type: [String], required: true },
    actualResult: { type: [String], required: true },
    passFail: {type: String},
    // status: {
    //   type: String,
    //   enum: ['draft', 'active', 'archived'],
    //   default: 'draft'
    // },
    // tags: { type: [String], default: [] },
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
    figmaUrl: { type: String },
    figmaFrameId: { type: String },
    figmaFileKey: { type: String },
    figmaFileName: { type: String },
    lastAccessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Create Model
const FigmaTestCase = mongoose.model<IFigmaTestCase>("FigmaTestCase", FigmaTestCaseSchema);

export default FigmaTestCase;