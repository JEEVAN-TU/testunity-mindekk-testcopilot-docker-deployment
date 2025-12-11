import mongoose, { Schema, Document, Types } from 'mongoose';

const TestCasePrioritySchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  color: {
    type: String,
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

export const TestCasePriorityModel = mongoose.model("TestCasePriority", TestCasePrioritySchema);
