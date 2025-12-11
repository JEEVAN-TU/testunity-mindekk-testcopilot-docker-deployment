import { Request, Response } from 'express';
import ConnectionHistoryModel from '../../models/ConnectionHistorySchema';

export const getFigmaConnections = async (req: Request, res: Response) => {
    const userId = (req as any).user.userId;
    const projectId = req.headers['project-id'] as string;

  try {
    const figmaConnections = await ConnectionHistoryModel.find({
      // userId,
      projectId,
      connectionType: 'figma'
    }).sort({ lastUsed: -1 });

    const formatted = figmaConnections.map(conn => ({
      id: conn._id,
      name: conn.name || conn.figmaName,
      figmaFileKey: conn.figmaFileKey,
      figmaAccessToken: conn.figmaAccessToken,
      connectionType: conn.connectionType,
      createdAt: conn.createdAt,
      lastUsed: conn.lastUsed
    }));

    res.status(200).json({ success: true, connections: formatted });
  } catch (err) {
    console.error('Error fetching figma connections:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getJiraConnections = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const projectId = req.headers['project-id'] as string;

  try {
    const jiraConnections = await ConnectionHistoryModel.find({
      userId,
      connectionType: 'jira',
      projectId,
    }).sort({ lastUsed: -1 });

    const formatted = jiraConnections.map(conn => ({
      id: conn._id,
      name: conn.name || conn.jiraName,
      jiraEmail: conn.jiraEmail,
      jiraHostUrl: conn.jiraHostUrl,
      connectionType: conn.connectionType,
      createdAt: conn.createdAt,
      lastUsed: conn.lastUsed
    }));

    res.status(200).json({ connections: formatted });
  } catch (err) {
    console.error('Error fetching jira connections:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
