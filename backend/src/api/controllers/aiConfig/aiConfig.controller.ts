import { Request, Response } from 'express';
import { AIConfigModel } from '../../models/aiConfig.model';
import { v4 as uuidv4 } from 'uuid';
import mongoose from 'mongoose';

// Get AI configuration for a project
export const getAIConfig = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Get AI Config request`);

    try {
        // Get projectId from URL params or headers
        const projectIdString = req.params.projectId || req.headers['project-id'] as string;
        const userId = req.body.userId || req.query.userId;

        if (!projectIdString) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required',
                requestId
            });
        }

        // Validate and convert projectId to ObjectId
        if (!mongoose.Types.ObjectId.isValid(projectIdString)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
                requestId
            });
        }

        const projectId = new mongoose.Types.ObjectId(projectIdString);

        // Find AI config for the project
        let aiConfig = await AIConfigModel.findOne({ projectId });

        // If no config exists, create default one
        if (!aiConfig) {
            console.log(`[${requestId}] No AI config found, creating default`);
            aiConfig = await AIConfigModel.create({
                projectId,
                userId,
                detailLevel: 'comprehensive',
                llmModel: 'gpt-4o',
                testCaseTypes: ['Functional', 'UI/UX'],
                aboutProject: '',
                autoReview: false,
                apiKeys: {}
            });
        }

        return res.status(200).json({
            success: true,
            data: aiConfig,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error getting AI config:`, error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to get AI configuration',
            requestId
        });
    }
};

// Save/Update AI configuration
export const saveAIConfig = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Save AI Config request`);

    try {
        // Get projectId from URL params or headers
        const projectIdString = req.params.projectId || req.headers['project-id'] as string;
        const { userId: bodyUserId, detailLevel, llmModel, testCaseTypes, aboutProject, autoReview, checkerModel, apiKeys } = req.body;
        
        // Debug logging
        console.log(`[${requestId}] Received apiKeys:`, JSON.stringify(apiKeys));
        
        // Get userId from body or authenticated user
        const userId = bodyUserId || (req as any).user?.userId || (req as any).user?._id;

        if (!projectIdString) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required',
                requestId
            });
        }

        // Validate and convert projectId to ObjectId
        if (!mongoose.Types.ObjectId.isValid(projectIdString)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
                requestId
            });
        }

        const projectId = new mongoose.Types.ObjectId(projectIdString);

        // Find existing config or create new
        let aiConfig = await AIConfigModel.findOne({ projectId });

        if (aiConfig) {
            // Update existing
            aiConfig.detailLevel = detailLevel || aiConfig.detailLevel;
            aiConfig.llmModel = llmModel || aiConfig.llmModel;
            aiConfig.testCaseTypes = testCaseTypes || aiConfig.testCaseTypes;
            aiConfig.aboutProject = aboutProject !== undefined ? aboutProject : aiConfig.aboutProject;
            aiConfig.autoReview = autoReview !== undefined ? autoReview : aiConfig.autoReview;
            aiConfig.checkerModel = checkerModel || aiConfig.checkerModel;
            
            // Update API keys if provided
            if (apiKeys) {
                aiConfig.apiKeys = {
                    ...aiConfig.apiKeys,
                    ...apiKeys
                };
            }

            await aiConfig.save();
            console.log(`[${requestId}] AI config updated for project ${projectId}`);
        } else {
            // Create new - userId is required for new configs
            if (!userId) {
                return res.status(400).json({
                    success: false,
                    message: 'User ID is required to create AI configuration',
                    requestId
                });
            }

            aiConfig = await AIConfigModel.create({
                projectId,
                userId,
                detailLevel: detailLevel || 'comprehensive',
                llmModel: llmModel || 'gpt-4o',
                testCaseTypes: testCaseTypes || ['Functional', 'UI/UX'],
                aboutProject: aboutProject || '',
                autoReview: autoReview || false,
                checkerModel,
                apiKeys: apiKeys || {}
            });
            console.log(`[${requestId}] New AI config created for project ${projectId}`);
        }

        return res.status(200).json({
            success: true,
            message: 'AI configuration saved successfully',
            data: aiConfig,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error saving AI config:`, error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to save AI configuration',
            requestId
        });
    }
};

// Delete AI configuration
export const deleteAIConfig = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Delete AI Config request`);

    try {
        // Get projectId from URL params or headers
        const projectIdString = req.params.projectId || req.headers['project-id'] as string;

        if (!projectIdString) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required',
                requestId
            });
        }

        // Validate and convert projectId to ObjectId
        if (!mongoose.Types.ObjectId.isValid(projectIdString)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
                requestId
            });
        }

        const projectId = new mongoose.Types.ObjectId(projectIdString);

        const result = await AIConfigModel.deleteOne({ projectId });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'AI configuration not found',
                requestId
            });
        }

        return res.status(200).json({
            success: true,
            message: 'AI configuration deleted successfully',
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error deleting AI config:`, error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete AI configuration',
            requestId
        });
    }
};
