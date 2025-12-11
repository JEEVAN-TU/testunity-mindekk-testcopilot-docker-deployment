import mongoose, { Schema, Document } from 'mongoose';
import User from './user.model';

export interface IProject extends Document {
    _id: mongoose.Types.ObjectId;
    projectId: string;
    title: string;
    description?: string;
    createdBy: mongoose.Types.ObjectId;
    owner: mongoose.Types.ObjectId;
    testingType: string[];
    avatar: string;
    members: mongoose.Types.ObjectId[];
    status: 'pending' | 'accepted' | 'expired';
    invitedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
    {
        projectId: {
            type: String,
            // optional: can be generated elsewhere
        },
        title: { type: String, required: true },
        description: { type: String },
        testingType: { type: [String], default: [] },
        avatar: { type: String },
        status: { type: String, enum: ['pending', 'accepted', 'expired'], default: 'pending' },
        invitedAt: { type: Date, default: Date.now },
        createdBy:
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            validate: {
                validator: async function (userId: mongoose.Types.ObjectId) {
                    const userExists = await User.exists({ _id: userId });
                    return !!userExists;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid created by ID. No user found with this ID."
            }
        },
        owner:
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            validate: {
                validator: async function (userId: mongoose.Types.ObjectId) {
                    const userExists = await User.exists({ _id: userId });
                    return !!userExists;  // Ensures only valid User IDs are allowed
                },
                message: "Invalid owner ID. No owner found with this ID."
            }
        },
    },
    {
        timestamps: true
    }
);

export const ProjectModel = mongoose.model<IProject>('Project', ProjectSchema);