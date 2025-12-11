import { Request, Response, RequestHandler } from 'express';
import userNotificationModel from '../../models/userNotification.model';
 
interface NotificationSettingsBody {
  testPlan?: boolean;
  testRunSummary?: boolean;
  companyNewsletter?: boolean;
  productUpdates?: boolean;
}
 
export const createNotificationSettings: RequestHandler = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const settings: NotificationSettingsBody = req.body;
 
    const updatedSettings = await userNotificationModel.findOneAndUpdate(
      { userId },
      { ...settings, userId },
      { new: true, upsert: true }
    );
 
    res.status(200).json({
      success: true,
      message: 'Notification settings updated successfully',
      data: {
        userId: updatedSettings.userId,
        testPlan: updatedSettings.testPlan,
        testRunSummary: updatedSettings.testRunSummary,
        companyNewsletter: updatedSettings.companyNewsletter,
        productUpdates: updatedSettings.productUpdates
      }
    });
  } catch (error: any) {
    console.error('Error updating notification settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification settings',
      error: error.message
    });
  }
};
 
export const getNotificationSettings: RequestHandler = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
 
    const notificationSettings = await userNotificationModel.findOne({ userId });
 
    if (!notificationSettings) {
      res.status(404).json({
        success: false,
        message: 'Notification settings not found for this user'
      });
      return;
    }
 
    res.status(200).json({
      success: true,
      message: 'Notification settings retrieved successfully',
      data: {
        userId: notificationSettings.userId,
        testPlan: notificationSettings.testPlan,
        testRunSummary: notificationSettings.testRunSummary,
        companyNewsletter: notificationSettings.companyNewsletter,
        productUpdates: notificationSettings.productUpdates
      }
    });
  } catch (error: any) {
    console.error('Error retrieving notification settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notification settings',
      error: error.message
    });
  }
};
 