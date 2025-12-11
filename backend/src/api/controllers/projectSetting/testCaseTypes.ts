import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { TestCaseTypeModel } from '../../models/testCaseTypes.model';

export const addTestCaseType = async (req: Request, res: Response) => {

    const projectId = req.headers['project-id'] as string;
    const { name, color } = req.body;
    const createdBy = (req as any).user.userId;

    const response = {
        success: false,
        data: '' as any,
        message: '',
    };

    try {
        if (!name || typeof name !== 'string') {
            response.message = 'Type name is required and must be a string.';
            res.status(400).json(response); return
        }

        if (!createdBy || !mongoose.Types.ObjectId.isValid(createdBy)) {
            response.message = 'Invalid or missing createdBy ID.';
            res.status(400).json(response); return
        }

        if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
            response.message = 'Invalid or missing project ID.';
            res.status(400).json(response); return
        }

        const existing = await TestCaseTypeModel.findOne({ name: name.trim(), projectId });
        if (existing) {
            response.message = 'Test case type already exists for this project.';
            res.status(400).json(response); return
        }

        const newType = await TestCaseTypeModel.create({
            name: name.trim(),
            color,
            projectId,
            createdBy
        });

        response.success = true;
        response.message = 'Test case type created successfully.';
        response.data = newType;
        res.status(201).json(response); return

    } catch (error: any) {
        console.error('Error creating test case type:', error);

        response.message = 'Server error while creating test case type.';
        res.status(500).json(response); return
    }
};

export const getTestCaseTypes = async (req: Request, res: Response) => {
    const projectId = req.headers['project-id'] as string;
    const response = {
        success: false,
        data: null as any,
        message: '',
        errors: null
    };

    try {
        if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
            response.message = 'Invalid or missing project ID.';
            res.status(400).json(response); return
        }

        const types = await TestCaseTypeModel.find({ projectId }).sort({ createdAt: 1 });

        response.success = true;
        response.message = 'Test case types fetched successfully.';
        response.data = types;
        res.status(200).json(response); return

    } catch (error: any) {
        console.error('Error fetching test case types:', error);

        response.message = 'Server error while fetching test case types.';
        res.status(500).json(response); return
    }
};

export const deleteTestCaseType = async (req: Request, res: Response) => {
    const { typeId: id } = req.params;
    const projectId = req.headers['project-id'] as string;
    const response = {
        success: false,
        data: null as any,
        message: '',
        errors: null as any
    };

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            response.message = 'Invalid type ID.';
            res.status(400).json(response); return
        }

        const deleted = await TestCaseTypeModel.findByIdAndDelete(id);

        if (!deleted) {
            response.message = 'Test case type not found.';
            res.status(404).json(response); return
        }

        response.success = true;
        response.message = 'Test case type deleted successfully.';
        response.data = deleted;
        res.status(200).json(response); return

    } catch (error: any) {
        console.error('Error deleting test case type:', error);

        response.message = 'Server error while deleting test case type.';
        response.errors = { server: error.message };
        res.status(500).json(response); return
    }
};

export const updateTestCaseType = async (req: Request, res: Response) => {
    const { typeId } = req.params;
    const projectId = req.headers['project-id'] as string;
    const { name, color } = req.body;

    const response = {
        success: false,
        data: null as any,
        message: '',
        errors: null as any
    };

    try {
        if (!mongoose.Types.ObjectId.isValid(typeId)) {
            response.message = 'Invalid type ID.';
            response.errors = { id: 'Must be a valid ObjectId' };
            res.status(400).json(response); return
        }

        if (!name && !color) {
            response.message = 'At least one field (name or color) must be provided.';
            response.errors = { input: 'Missing name or color to update' };
            res.status(400).json(response); return
        }

        const updated = await TestCaseTypeModel.findByIdAndUpdate(
            typeId,
            { ...(name && { name }), ...(color && { color }) },
            { new: true }
        );

        if (!updated) {
            response.message = 'Test case type not found.';
            res.status(404).json(response); return
        }

        response.success = true;
        response.message = 'Test case type updated successfully.';
        response.data = updated;
        res.status(200).json(response); return

    } catch (error: any) {
        console.error('Error updating test case type:', error);

        response.message = 'Server error while updating test case type.';
        response.errors = { server: error.message };
        res.status(500).json(response); return
    }
};
