import mongoose from 'mongoose';
// import { IUser } from "./user.model"; // Import your User interface
import User from "./user.model";

const integrationSchema = new mongoose.Schema(
    {
        userId: {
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
        service: {
            type: String,
            enum: ['figma', 'github', 'jira'],
            required: true
        },
        accessToken: { type: String, required: true },
        fileKey: { type: String, required: true },
        lastAccessedAt: { type: Date },
        name: { type: String },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },
        resources: [
            {
                key: String, // for Figma, could be fileKey
                name: String,
                additionalInfo: mongoose.Schema.Types.Mixed,
                createdAt: { type: Date, default: Date.now }
            }
        ],
        createdAt: { type: Date, default: Date.now }
    },
    { timestamps: true }
);

export default mongoose.model('Integration', integrationSchema);
