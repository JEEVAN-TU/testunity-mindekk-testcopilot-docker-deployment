import mongoose, { Schema, Document, Date } from "mongoose";
import { IUser } from "./user.model"; // Import your User interface
import User from "./user.model";

export interface IScreenshotTestCase extends Document {
  testCaseId: string;
  title: string;
  preCondition: string;
  steps: string[];
  expectedResults: string[];
  passFail: string;
  status: 'draft' | 'active' | 'archived';
  tags: string[];
  createdBy: IUser['_id']; // Reference to the User who created this
  screenshotUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const ScreenshotTestCaseSchema: Schema = new Schema(
  {
    testCaseId: { type: String },
    title: { type: String, required: true },
    preCondition: { type: String, required: true },
    steps: { type: [String], required: true },
    expectedResult: { type: [String], required: true },
    actualResult: { type: [String], required: true },
    passFail: {type: String},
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
    screenshotUrl: {type: String},
  },
  { timestamps: true }
);

// Create Model
const ScreenshotTestCase = mongoose.model<IScreenshotTestCase>("ScreenshotTestCase", ScreenshotTestCaseSchema);

export default ScreenshotTestCase;