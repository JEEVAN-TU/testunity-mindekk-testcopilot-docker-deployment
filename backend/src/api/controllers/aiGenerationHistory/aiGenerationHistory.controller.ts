import { Request, Response } from 'express';
import { AIGenerationHistoryModel } from '../../models/aiGenerationHistory.model';
import { v4 as uuidv4 } from 'uuid';
import mongoose from 'mongoose';

// Get AI generation history for a project
export const getGenerationHistory = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Get AI Generation History request`);

    try {
        const projectId = req.params.projectId || req.query.projectId as string;
        const { startDate, endDate, generationType, limit = 100, skip = 0 } = req.query;

        if (!projectId) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required',
                requestId
            });
        }

        // Validate projectId
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
                requestId
            });
        }

        // Build query
        const query: any = { projectId: new mongoose.Types.ObjectId(projectId) };

        // Add date range filter
        if (startDate || endDate) {
            query.generatedAt = {};
            if (startDate) query.generatedAt.$gte = new Date(startDate as string);
            if (endDate) query.generatedAt.$lte = new Date(endDate as string);
        }

        // Add generation type filter
        if (generationType) {
            query.generationType = generationType;
        }

        // Fetch history with pagination
        const history = await AIGenerationHistoryModel.find(query)
            .sort({ generatedAt: -1 })
            .limit(Number(limit))
            .skip(Number(skip))
            .populate('userId', 'name email')
            .lean();

        // Get total count for pagination
        const total = await AIGenerationHistoryModel.countDocuments(query);

        // Calculate statistics
        const stats = await AIGenerationHistoryModel.aggregate([
            { $match: query },
            {
                $group: {
                    _id: null,
                    totalGenerations: { $sum: 1 },
                    totalTestCases: { $sum: '$testCasesGenerated' },
                    avgTestCasesPerGeneration: { $avg: '$testCasesGenerated' },
                    avgProcessingTime: { $avg: '$processingTime' }
                }
            }
        ]);

        console.log(`[${requestId}] Found ${history.length} history records`);

        return res.status(200).json({
            success: true,
            data: {
                history,
                pagination: {
                    total,
                    limit: Number(limit),
                    skip: Number(skip),
                    hasMore: total > Number(skip) + history.length
                },
                stats: stats[0] || {
                    totalGenerations: 0,
                    totalTestCases: 0,
                    avgTestCasesPerGeneration: 0,
                    avgProcessingTime: 0
                }
            },
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error fetching generation history:`, error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch generation history',
            error: error.message,
            requestId
        });
    }
};

// Log a new AI generation
export const logGeneration = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Log AI Generation request`);

    try {
        const {
            projectId,
            userId,
            generationType,
            testCasesGenerated,
            aiConfig,
            context,
            requirements,
            userFlow,
            imageUrl,
            figmaFrameId,
            jiraStoryId,
            testCaseIds,
            processingTime
        } = req.body;

        if (!projectId || !userId || !generationType || testCasesGenerated === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields',
                requestId
            });
        }

        const history = await AIGenerationHistoryModel.create({
            projectId,
            userId,
            generationType,
            testCasesGenerated,
            aiConfig,
            context,
            requirements,
            userFlow,
            imageUrl,
            figmaFrameId,
            jiraStoryId,
            testCaseIds: testCaseIds || [],
            processingTime
        });

        console.log(`[${requestId}] Generation history logged with ID: ${history._id}`);

        return res.status(201).json({
            success: true,
            data: history,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error logging generation:`, error);
        return res.status(500).json({
            success: false,
            message: 'Failed to log generation',
            error: error.message,
            requestId
        });
    }
};

// Get generation statistics by type
export const getGenerationStatsByType = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Get Generation Stats by Type request`);

    try {
        const projectId = req.params.projectId || req.query.projectId as string;

        if (!projectId) {
            return res.status(400).json({
                success: false,
                message: 'Project ID is required',
                requestId
            });
        }

        const stats = await AIGenerationHistoryModel.aggregate([
            { $match: { projectId: new mongoose.Types.ObjectId(projectId) } },
            {
                $group: {
                    _id: '$generationType',
                    count: { $sum: 1 },
                    totalTestCases: { $sum: '$testCasesGenerated' },
                    avgTestCases: { $avg: '$testCasesGenerated' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        return res.status(200).json({
            success: true,
            data: stats,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error fetching stats:`, error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch statistics',
            error: error.message,
            requestId
        });
    }
};

// Delete generation history (optional - for cleanup)
export const deleteGenerationHistory = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    console.log(`[${requestId}] Delete Generation History request`);

    try {
        const { historyId } = req.params;

        if (!historyId) {
            return res.status(400).json({
                success: false,
                message: 'History ID is required',
                requestId
            });
        }

        const result = await AIGenerationHistoryModel.deleteOne({ _id: historyId });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: 'History record not found',
                requestId
            });
        }

        return res.status(200).json({
            success: true,
            message: 'History record deleted successfully',
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId}] Error deleting history:`, error);
        return res.status(500).json({
            success: false,
            message: 'Failed to delete history record',
            error: error.message,
            requestId
        });
    }
};
