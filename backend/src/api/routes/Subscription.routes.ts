import express from "express";
import {
    createSubscriptionPlan,
    getSubscriptionPlan,
    getSubscriptionPlanbyId,
    deleteSubscriptionPlan,
} from "../controllers/subscriptioController/subscription.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const subscriptionRouter = express.Router();

subscriptionRouter.post('/createSubscriptionPlan', createSubscriptionPlan);
subscriptionRouter.get('/getSubscriptionPlan', getSubscriptionPlan);
subscriptionRouter.get('/getSubscriptionPlanbyId/:subId', getSubscriptionPlanbyId);
subscriptionRouter.delete('/deleteSubscriptionPlan/:subId', deleteSubscriptionPlan);

export default subscriptionRouter;