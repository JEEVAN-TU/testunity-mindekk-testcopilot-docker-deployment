import mongoose, { Schema, Document } from 'mongoose';

export interface IConnectionHistory extends Document {
    userId: mongoose.Types.ObjectId;
    // projectId?: mongoose.Types.ObjectId;
    projectId?: any;
    connectionType: 'figma' | 'jira';
    // Common Fields
    name?: string;
    createdAt: Date;
    lastUsed?: Date;

    // Figma Fields
    figmaFileKey?: string;
    figmaAccessToken?: string;
    figmaName?: string;

    // Jira Fields
    jiraEmail?: string;
    jiraApiToken?: string;
    jiraHostUrl?: string;
    jiraName?: string;
}

const ConnectionHistorySchema = new Schema<IConnectionHistory>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        // required: true
    },
    projectId: {
        type: Schema.Types.ObjectId,
        ref: 'Project',
        // required: true
    },
    connectionType: {
        type: String,
        enum: ['figma', 'jira'],
        required: true
    },
    name: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    lastUsed: Date,

    // Figma Fields
    figmaFileKey: String,
    figmaAccessToken: String,
    figmaName: String,

    // Jira Fields
    jiraEmail: String,
    jiraApiToken: String,
    jiraHostUrl: String,
    jiraName: String
});

const ConnectionHistoryModel = mongoose.model<IConnectionHistory>(
    'ConnectionHistory',
    ConnectionHistorySchema
);

export default ConnectionHistoryModel;
