import mongoose, { Document, Schema } from 'mongoose';

export interface IAIGenerationHistory extends Document {
    projectId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    generationType: 'text' | 'screenshot' | 'figma' | 'jira';
    testCasesGenerated: number;
    aiConfig: {
        llmModel: string;
        detailLevel: string;
        testCaseTypes: string[];
        autoReview: boolean;
        checkerModel?: string;
    };
    context?: string;
    requirements?: string;
    userFlow?: string;
    imageUrl?: string;
    figmaFrameId?: string;
    jiraStoryId?: string;
    generatedAt: Date;
    testCaseIds: mongoose.Types.ObjectId[];
    processingTime?: number; // Time taken to generate (in seconds)
}

const AIGenerationHistorySchema = new Schema<IAIGenerationHistory>(
    {
        projectId: {
            type: Schema.Types.ObjectId,
            ref: 'Project',
            required: true,
            index: true
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        generationType: {
            type: String,
            enum: ['text', 'screenshot', 'figma', 'jira'],
            required: true
        },
        testCasesGenerated: {
            type: Number,
            required: true,
            default: 0
        },
        aiConfig: {
            llmModel: {
                type: String,
                required: true
            },
            detailLevel: {
                type: String,
                required: true
            },
            testCaseTypes: {
                type: [String],
                default: []
            },
            autoReview: {
                type: Boolean,
                default: false
            },
            checkerModel: {
                type: String
            }
        },
        context: {
            type: String
        },
        requirements: {
            type: String
        },
        userFlow: {
            type: String
        },
        imageUrl: {
            type: String
        },
        figmaFrameId: {
            type: String
        },
        jiraStoryId: {
            type: String
        },
        generatedAt: {
            type: Date,
            default: Date.now,
            index: true
        },
        testCaseIds: [{
            type: Schema.Types.ObjectId,
            ref: 'TestCase'
        }],
        processingTime: {
            type: Number // in seconds
        }
    },
    {
        timestamps: true
    }
);

// Indexes for efficient queries
AIGenerationHistorySchema.index({ projectId: 1, generatedAt: -1 });
AIGenerationHistorySchema.index({ userId: 1, generatedAt: -1 });
AIGenerationHistorySchema.index({ generationType: 1, generatedAt: -1 });

export const AIGenerationHistoryModel = mongoose.model<IAIGenerationHistory>(
    'AIGenerationHistory',
    AIGenerationHistorySchema
);
