import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { TestCasePriorityModel } from '../../models/testCasePriority.model';

export const addTestCasePriority = async (req: Request, res: Response) => {
    const { name, color } = req.body;
    const projectId = req.headers['project-id'] as string;
    const createdBy = (req as any).user.userId;

    const response = { success: false, data: null as any, message: '', errors: null as any };

    try {
        if (!name || typeof name !== 'string') {
            response.message = 'Priority name is required.';
            response.errors = { name: 'Invalid or missing priority name' };
            res.status(400).json(response); return;
        }

        if (!createdBy || !mongoose.Types.ObjectId.isValid(createdBy)) {
            response.message = 'Invalid createdBy.';
            response.errors = { createdBy: 'Must be a valid ObjectId' };
            res.status(400).json(response); return;
        }

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            response.message = 'Invalid project ID.';
            response.errors = { projectId: 'Must be a valid ObjectId' };
            res.status(400).json(response); return;
        }

        const exists = await TestCasePriorityModel.findOne({ name: name.trim(), projectId });
        if (exists) {
            response.message = 'Priority already exists for this project.';
            response.errors = { name: 'Duplicate priority name' };
            res.status(400).json(response); return;
        }

        const newPriority = await TestCasePriorityModel.create({
            name: name.trim(),
            color,
            projectId,
            createdBy
        });

        response.success = true;
        response.message = 'Priority created successfully.';
        response.data = newPriority;
        res.status(201).json(response); return;

    } catch (error: any) {
        response.message = 'Server error.';
        response.errors = { server: error.message };
        res.status(500).json(response); return;
    }
};

export const getTestCasePriorities = async (req: Request, res: Response) => {
    const projectId = req.headers['project-id'] as string;
    const createdBy = (req as any).user.userId;
    const response = { success: false, data: null as any, message: '', errors: null as any };

    try {
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            response.message = 'Invalid project ID.';
            response.errors = { projectId: 'Must be a valid ObjectId' };
            res.status(400).json(response); return;
        }

        const priorities = await TestCasePriorityModel.find({ projectId }).sort({ createdAt: 1 }).select('name color');

        response.success = true;
        response.message = 'Priorities fetched successfully.';
        response.data = priorities;
        res.status(200).json(response); return;

    } catch (error: any) {
        response.message = 'Error fetching priorities.';
        response.errors = { server: error.message };
        res.status(500).json(response); return;
    }
};

export const updateTestCasePriority = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, color } = req.body;

    const response = { success: false, data: null as any, message: '', errors: null as any };

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            response.message = 'Invalid priority ID.';
            response.errors = { id: 'Must be a valid ObjectId' };
            res.status(400).json(response); return;
        }

        if (!name && !color) {
            response.message = 'At least one field (name or color) must be provided.';
            res.status(400).json(response); return;
        }

        const updated = await TestCasePriorityModel.findByIdAndUpdate(
            id,
            { ...(name && { name }), ...(color && { color }) },
            { new: true }
        );

        if (!updated) {
            response.message = 'Priority not found.';
            res.status(404).json(response); return;
        }

        response.success = true;
        response.message = 'Priority updated successfully.';
        response.data = updated;
        res.status(200).json(response); return;

    } catch (error: any) {
        response.message = 'Server error while updating.';
        response.errors = { server: error.message };
        res.status(500).json(response); return;
    }
};

export const deleteTestCasePriority = async (req: Request, res: Response) => {
    const { id } = req.params;

    const response = { success: false, data: null as any, message: '', errors: null as any };

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            response.message = 'Invalid priority ID.';
            response.errors = { id: 'Must be a valid ObjectId' };
            res.status(400).json(response); return;
        }

        const deleted = await TestCasePriorityModel.findByIdAndDelete(id);

        if (!deleted) {
            response.message = 'Priority not found.';
            res.status(404).json(response); return;
        }

        response.success = true;
        response.message = 'Priority deleted successfully.';
        response.data = deleted;
        res.status(200).json(response); return;

    } catch (error: any) {
        response.message = 'Server error during deletion.';
        response.errors = { server: error.message };
        res.status(500).json(response); return;
    }
};

