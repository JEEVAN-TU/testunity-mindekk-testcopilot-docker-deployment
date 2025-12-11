import mongoose, { Schema, Document } from 'mongoose';
import User from './user.model';

export interface IProjectUser extends Document {
    memberId: string
    _id: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    projectId: mongoose.Types.ObjectId;
    role: 'admin' | 'member';
    status: 'pending'| 'accepted'| 'rejected'
    inviteToken?: string;
    inviteExpires?: Date;
}

const ProjectUserSchema = new Schema<IProjectUser>(
    {
        memberId: { type: String },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
        role: {
            type: String,
            enum: ['admin', 'member'],
            default: 'admin'
        },
        status: {
            type: String,
            enum: ['pending', 'accepted', 'rejected'],
            default: 'pending'
        },
        inviteToken: { type: String },
        inviteExpires: { type: Date }
    },
    { timestamps: true }
);

export const ProjectUserModel = mongoose.model<IProjectUser>('ProjectUser', ProjectUserSchema);
export default ProjectUserModel;
