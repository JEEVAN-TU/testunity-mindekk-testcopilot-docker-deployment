import { Request, Response } from "express";
import { SubscriptionPlanModel } from '../../models/subscriptions.model';

export const createSubscriptionPlan = async (req: Request, res: Response) => {
    try {
        const { name, price, billingCycle, features, availableSpots } = req.body;

        // Validate required fields
        if (!name || price === undefined || !billingCycle) {
            res.status(400).json({ message: 'Name, price, and billing cycle are required' }); return;
        }

        const newPlan = new SubscriptionPlanModel({
            name,
            price,
            billingCycle,
            features: features || {},
            availableSpots
        });

        const savedPlan = await newPlan.save();
        res.status(201).json(savedPlan);
    } catch (error: any) {
        if (error.code === 11000) { // Duplicate key error
            res.status(400).json({ message: 'Subscription plan with this name already exists' });
        } else {
            console.error('Error creating subscription plan:', error);
            res.status(500).json({ message: 'Server error while creating subscription plan' });
        }
    }
};

export const getSubscriptionPlan = async (req: Request, res: Response) => {
    try {
        const plans = await SubscriptionPlanModel.find({ isActive: true });
        res.json(plans);
    } catch (error) {
        console.error('Error fetching subscription plans:', error);
        res.status(500).json({ message: 'Server error while fetching subscription plans' });
    }
}

export const getSubscriptionPlanbyId = async (req: Request, res: Response) => {
    try {
        const plan = await SubscriptionPlanModel.findById(req.params.subId);

        if (!plan) {
            res.status(404).json({ message: 'Subscription plan not found' }); return;
        }

        if (!plan.isActive) {
            res.status(404).json({ message: 'This subscription plan is no longer available' }); return;
        }

        res.json(plan);
    } catch (error) {
        console.error('Error fetching subscription plan:', error);
        res.status(500).json({ message: 'Server error while fetching subscription plan' });
    }
}

export const deleteSubscriptionPlan = async (req: Request, res: Response) => {
    try {
        const plan = await SubscriptionPlanModel.findById(req.params.id);

        if (!plan) {
            res.status(404).json({ message: 'Subscription plan not found' }); return;
        }
        await SubscriptionPlanModel.findByIdAndDelete(req.params.id);

        res.json({ message: 'Subscription plan deactivated successfully' }); return;
    } catch (error) {
        console.error('Error deleting subscription plan:', error);
        res.status(500).json({ message: 'Server error while deleting subscription plan' });
    }
}
