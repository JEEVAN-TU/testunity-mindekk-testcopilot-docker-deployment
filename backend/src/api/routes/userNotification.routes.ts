import express from "express";
import {
    createNotificationSettings,
    getNotificationSettings
} from "../controllers/userNotification/userNotification.controller";
 
const userNotificationRouter = express.Router();
 
userNotificationRouter.post("/create/:userId", createNotificationSettings);
userNotificationRouter.get("/get/:userId", getNotificationSettings);
 
export default userNotificationRouter;