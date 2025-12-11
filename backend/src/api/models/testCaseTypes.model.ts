import mongoose, { Schema, Document, Types } from 'mongoose';

const TestCaseTypeSchema = new Schema({
  name: {
    type: String,
    required: true
  },
  color: {
    type: String, // Optional, if you want colored tags like in UI
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  }
}, {
  timestamps: true
});

export const TestCaseTypeModel = mongoose.model("TestCaseType", TestCaseTypeSchema);
