import { Request, Response } from 'express';
import TestRunModel from '../../models/testRun.model';

export const updateTestRunSettings = async (req: Request, res: Response) => {
    try {
        const projectId = req.headers['project-id'] as string;
        const { testRunId } = req.params;
        const { autoComplete, allowUpdatesInClosedRun } = req.body;

        // Optional: Validate testRunId
        if (!testRunId) {
            res.status(400).json({ error: 'Test run ID is required.' }); return;
        }

        // Validate payload
        if (typeof autoComplete !== 'boolean' && typeof allowUpdatesInClosedRun !== 'boolean') {
            res.status(400).json({ error: 'At least one setting (autoComplete or allowUpdatesInClosedRun) must be provided and must be a boolean.' }); return;
        }

        // Build dynamic update object
        const updateData: Partial<{ autoComplete: boolean; allowUpdatesInClosedRun: boolean }> = {};
        if (typeof autoComplete === 'boolean') updateData.autoComplete = autoComplete;
        if (typeof allowUpdatesInClosedRun === 'boolean') updateData.allowUpdatesInClosedRun = allowUpdatesInClosedRun;

        // Update in DB
        const updatedTestRun = await TestRunModel.findByIdAndUpdate(
            testRunId,
            { $set: updateData },
            { new: true }
        );

        if (!updatedTestRun) {
            res.status(404).json({ error: 'Test run not found.' }); return;
        }

        res.status(200).json({
            message: 'Test run settings updated successfully.',
            data: updatedTestRun
        }); return;

    } catch (error) {
        res.status(500).json({ error: 'Server error', details: (error as Error).message }); return;
    }
};