import mongoose, { Schema, Document } from 'mongoose';

export interface IAIConfig extends Document {
    _id: mongoose.Types.ObjectId;
    projectId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    
    // Detail level for test case generation
    detailLevel: 'basic' | 'comprehensive' | 'detailed';
    
    // LLM Model selection
    llmModel: string; // e.g., 'gpt-4o', 'claude-3-5-sonnet', 'gemini-1.5-pro'
    
    // Test case types to generate
    testCaseTypes: string[]; // ['Functional', 'UI/UX', 'Accessibility', 'Performance', 'Security', 'Integration']
    
    // Project context
    aboutProject?: string;
    
    // Auto-review settings
    autoReview: boolean;
    checkerModel?: string; // Model used for reviewing test cases
    
    // API Keys (encrypted)
    apiKeys: {
        openai?: string;
        anthropic?: string;
        google?: string;
    };
    
    createdAt: Date;
    updatedAt: Date;
}

const AIConfigSchema = new Schema<IAIConfig>(
    {
        projectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Project',
            required: true,
            index: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        detailLevel: {
            type: String,
            enum: ['basic', 'comprehensive', 'detailed'],
            default: 'comprehensive'
        },
        llmModel: {
            type: String,
            required: true,
            default: 'gpt-4o'
        },
        testCaseTypes: {
            type: [String],
            default: ['Functional', 'UI/UX']
        },
        aboutProject: {
            type: String,
            default: ''
        },
        autoReview: {
            type: Boolean,
            default: false
        },
        checkerModel: {
            type: String
        },
        apiKeys: {
            openai: { type: String },
            anthropic: { type: String },
            google: { type: String }
        }
    },
    {
        timestamps: true
    }
);

// Index for faster project-based queries
AIConfigSchema.index({ projectId: 1, userId: 1 });

export const AIConfigModel = mongoose.model<IAIConfig>('AIConfig', AIConfigSchema);
