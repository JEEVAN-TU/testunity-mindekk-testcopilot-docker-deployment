import { Request, Response } from "express";
import { ProjectModel } from "../../models/project.model";
import ProjectUserModel from '../../models/projectUser.model';
import User from "../../models/user.model";
import mongoose from "mongoose";
import bcrypt from 'bcryptjs';
import { sendEmail } from '../../utils/sendGridMailService';
const FRONTEND_URL = process.env.FRONTEND_URL
import {
    generateNewUserInviteEmail,
    generateExistingUserInviteEmail
} from '../../utils/emailTemplates/projectInvite';
console.log('front end url: ', FRONTEND_URL);

export const createProject = async (req: Request, res: Response) => {
    try {
        const { title, description, testingType, avatar, createdBy, members = [] } = req.body;

        const createdByUser = await User.findById(createdBy);
        if (!createdByUser) {
            res.status(400).json({ success: false, message: 'Invalid createdBy ID' }); return
        }

        // Create project
        const newProject = new ProjectModel({ title, description, testingType, avatar, createdBy });
        await newProject.save();

        // Add creator as admin
        const adminLast = await ProjectUserModel
            .find({ projectId: newProject._id })
            .sort({ memberId: -1 })
            .limit(1);

        const nextAdminId = adminLast.length > 0 && adminLast[0].memberId
            ? parseInt(adminLast[0].memberId.split("-")[1]) + 1
            : 1;

        const adminMemberId = `TM-${nextAdminId}`;

        await ProjectUserModel.create({
            memberId: adminMemberId,
            userId: createdBy,
            projectId: newProject._id,
            role: 'admin',
            status: 'accepted'
        });

        // Set creator's current project
        await User.findByIdAndUpdate(createdBy, { currentProjectId: newProject._id });

        const addedMemberIds: mongoose.Types.ObjectId[] = [];

        for (const email of members) {
            let user = await User.findOne({ email });
            const role = 'member';
            if (!user) {
                // Create new user
                const randomPassword = generateStrongPassword();
                const hashedPassword = await bcrypt.hash(randomPassword, 10);

                user = new User({
                    email,
                    password: hashedPassword,
                    name: email.split('@')[0],
                    isVerified: true
                });

                await user.save();

                const inviteLink = `${FRONTEND_URL}/invite-accept?projectId=${newProject._id}&userId=${user._id}&role=member`;
                // New user invite email
                const { subject, text, html } = generateNewUserInviteEmail(
                    email,
                    title,
                    randomPassword,
                    newProject._id.toString(),
                    user._id.toString(),
                    role,
                    FRONTEND_URL || "https://www.testcopilot.testbuddy.io"
                );
                await sendEmail({ to: email, subject, text, html });
                await ProjectUserModel.create({
                    // memberId: adminMemberId,
                    userId:  user._id,
                    projectId: newProject._id,
                    role: 'member',
                    status: 'pending'
                });
            } else {
                // Add only if not already added
                const alreadyInProject = await ProjectUserModel.exists({
                    userId: user._id,
                    projectId: newProject._id
                });

                if (!alreadyInProject) {
                    const last = await ProjectUserModel
                        .find({ projectId: newProject._id })
                        .sort({ memberId: -1 })
                        .limit(1);

                    const nextId =
                        last.length > 0 && last[0].memberId
                            ? parseInt(last[0].memberId.split("-")[1]) + 1
                            : 1;

                    const memberId = `TM-${nextId}`;

                    await ProjectUserModel.create({
                        memberId,
                        userId: user._id,
                        projectId: newProject._id,
                        role: 'member',
                        status: 'pending'
                    });

                    addedMemberIds.push(user._id);

                    // Send invite to existing user
                    const inviteLink = `${FRONTEND_URL}/invite-accept?projectId=${newProject._id}&userId=${user._id}&role=member`;
                    // Existing user invite email
                    const { subject, text, html } = generateExistingUserInviteEmail(
                        user.name,
                        email,
                        title,
                        newProject._id.toString(),
                        user._id.toString(),
                        role,
                        FRONTEND_URL || "https://www.testcopilot.testbuddy.io"
                    );

                    await sendEmail({ to: email, subject, text, html });
                }
            }
        }

        res.status(200).json({
            success: true,
            message: 'Project created and members invited successfully.',
            data: newProject,
            invitedMembers: addedMemberIds
        }); return

    } catch (error: any) {
        console.error('Error creating project:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create project',
            error: error.message
        }); return
    }
};


//TO BE CLEANED IF THE ABOVE API WORKS PROPerly
// export const createProject = async (req: Request, res: Response) => {
//     try {
//         const { title, description, testingType, avatar, createdBy, members = [] } = req.body;

//         const createdByUser = await User.findById(createdBy);
//         if (!createdByUser) {
//             res.status(400).json({ success: false, message: 'Invalid createdBy ID' }); return
//         }

//         // Create project
//         const newProject = new ProjectModel({ title, description, testingType, avatar, createdBy });
//         await newProject.save();

//         // Add creator as admin
//         const adminLast = await ProjectUserModel
//             .find({ projectId: newProject._id })
//             .sort({ memberId: -1 })
//             .limit(1);

//         const nextAdminId = adminLast.length > 0 && adminLast[0].memberId
//             ? parseInt(adminLast[0].memberId.split("-")[1]) + 1
//             : 1;

//         const adminMemberId = `TM-${nextAdminId}`;

//         await ProjectUserModel.create({
//             memberId: adminMemberId,
//             userId: createdBy,
//             projectId: newProject._id,
//             role: 'admin',
//             status: 'accepted'
//         });

//         // Set creator's current project
//         await User.findByIdAndUpdate(createdBy, { currentProjectId: newProject._id });

//         const addedMemberIds: mongoose.Types.ObjectId[] = [];

//         for (const email of members) {
//             let user = await User.findOne({ email });

//             if (!user) {
//                 // Create new user
//                 const randomPassword = generateStrongPassword();
//                 const hashedPassword = await bcrypt.hash(randomPassword, 10);

//                 user = new User({
//                     email,
//                     password: hashedPassword,
//                     name: email.split('@')[0],
//                     isVerified: true
//                 });

//                 await user.save();

//                 const inviteLink = `${FRONTEND_URL}/invite-accept?projectId=${newProject._id}&userId=${user._id}&role=member`;

//                 await sendEmail({
//                     to: email,
//                     subject: `You've been invited to join project "${title}"`,
//                     html: `
//                         <p>Hi ${email},</p>
//                         <p>You've been added to the project "<strong>${title}</strong>".</p>
//                         <p><a href="${inviteLink}">Click to join</a></p>
//                         <ul>
//                             <li>Email: ${email}</li>
//                             <li>Password: ${randomPassword}</li>
//                         </ul>
//                     `.trim(),
//                     text: `Hi ${email},\n\nYou've been added to the project \"${title}\".\nClick to join: ${inviteLink}\nEmail: ${email}\nPassword: ${randomPassword}`.trim()
//                 });
//             } else {
//                 // Send invite to existing user
//                 const inviteLink = `${FRONTEND_URL}/invite-accept?projectId=${newProject._id}&userId=${user._id}&role=member`;

//                 await sendEmail({
//                     to: email,
//                     subject: `You're invited to join "${title}"`,
//                     text: `
// Hi ${user.name || email},

// You've been invited to join the project "${title}".

// Click the link to join:
// ${inviteLink}
//                     `.trim()
//                 });
//             }

//             // ✅ Add only if not already added
//             const alreadyInProject = await ProjectUserModel.exists({
//                 userId: user._id,
//                 projectId: newProject._id
//             });

//             if (!alreadyInProject) {
//                 const last = await ProjectUserModel
//                     .find({ projectId: newProject._id })
//                     .sort({ memberId: -1 })
//                     .limit(1);

//                 const nextId = last.length > 0 && last[0].memberId
//                     ? parseInt(last[0].memberId.split("-")[1]) + 1
//                     : 1;

//                 const memberId = `TM-${nextId}`;

//                 await ProjectUserModel.create({
//                     memberId,
//                     userId: user._id,
//                     projectId: newProject._id,
//                     role: 'member',
//                     status: 'pending'
//                 });

//                 addedMemberIds.push(user._id);
//             }
//         }

//         res.status(200).json({
//             success: true,
//             message: 'Project created and members invited successfully.',
//             data: newProject,
//             invitedMembers: addedMemberIds
//         }); return

//     } catch (error: any) {
//         console.error('Error creating project:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Failed to create project',
//             error: error.message
//         }); return
//     }
// };

function generateStrongPassword(length = 12): string {
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*';

    if (length < 4) throw new Error('Password length must be at least 4 characters.');

    // Guarantee one character from each category
    const mandatoryChars = [
        upper[Math.floor(Math.random() * upper.length)],
        lower[Math.floor(Math.random() * lower.length)],
        numbers[Math.floor(Math.random() * numbers.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
    ];

    const all = upper + lower + numbers + symbols;
    const remainingLength = length - mandatoryChars.length;

    let password = mandatoryChars;

    for (let i = 0; i < remainingLength; i++) {
        password.push(all[Math.floor(Math.random() * all.length)]);
    }

    // Shuffle the password
    for (let i = password.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [password[i], password[j]] = [password[j], password[i]];
    }

    return password.join('');
}

export const acceptProjectInvite = async (req: Request, res: Response) => {
    try {
        const { projectId, userId, role } = req.body;

        const user = await User.findById(userId);
        const project = await ProjectModel.findById(projectId);

        if (!user || !project) {
            res.status(404).json({ message: 'Invalid project or user ID.' }); return;
        }

        const projectUser = await ProjectUserModel.findOne({ userId, projectId });

        if (!projectUser) {
            res.status(400).json({
                success: false,
                message: 'No invite found. You must be invited to this project first.',
            }); return;
        }

        if (projectUser.status === 'accepted') {
            res.status(200).json({
                message: 'You have already accepted this invite.',
                memberId: projectUser.memberId,
            }); return;
        }

        // Update status to accepted and role (optional)
        projectUser.status = 'accepted';
        if (role) projectUser.role = role;
        await projectUser.save();

        await User.findByIdAndUpdate(userId, {
            currentProjectId: projectId,
        });

        res.status(200).json({
            success: true,
            message: `Joined project "${project.title}" successfully.`,
            memberId: projectUser.memberId,
        }); return;
    } catch (error) {
        console.error('Error accepting invite:', error);
        res.status(500).json({
            message: 'Error accepting invite',
            error,
        }); return;
    }
};

export const getProjectsForUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = req.params.userId;

        if (!userId) {
            res.status(400).json({
                success: false,
                message: 'Missing userId',
            });
            return;
        }

        const projectMemberships = await ProjectUserModel.find({ userId, status: 'accepted' }).lean();

        if (!projectMemberships.length) {
            res.status(200).json({
                success: true,
                data: [],
                message: 'No projects found for this user.',
            });
            return;
        }

        const projectIds = projectMemberships.map((pm) => pm.projectId);

        const projects = await ProjectModel.find({ _id: { $in: projectIds } })
            .select('id title')
            .lean();

        res.status(200).json({
            success: true,
            data: projects,
        });
    } catch (error) {
        console.error('Error fetching user projects:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch projects',
            error: error instanceof Error ? error.message : 'Unknown error occurred',
        });
    }
};

//GET BY OWNER
export const getProjectsByOwner = async (req: Request, res: Response) => {
    try {
        const { createdId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(createdId)) {
            res.status(400).json({ message: "Invalid user ID" }); return;
        }

        const projects = await ProjectModel
            .find({ _id: createdId })
            .populate("createdBy", "name email");

        res.status(200).json({
            success: true,
            data: projects
        });
    } catch (error) {
        res.status(500).json({ message: (error as Error).message });
    }
};

// READ ONE
export const getProjectById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({ message: "Invalid project ID" }); return;
        }

        const project = await ProjectModel.findById(id).populate("createdBy", "name email");

        if (!project) {
            res.status(404).json({ message: "Project not found" }); return;
        }

        res.status(200).json(project);
    } catch (error) {
        res.status(500).json({ message: (error as Error).message });
    }
};

export const updateProject = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params; // Using projectId to match the route parameter


        // Destructure request body
        const {
            title,
            description,
            testingType,
            avatar,
            createdBy,
            owner
        } = req.body;

        // Validate project ID
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            console.log('Invalid project ID format:', projectId);
            res.status(400).json({
                success: false,
                message: "Invalid project ID format"
            });
            return;
        }

        // Prepare update object (ignore undefined fields)
        const updateData: Partial<{
            title: string;
            description: string;
            testingType: string[];
            avatar: string;
            createdBy: string;
            owner: string;
        }> = {};

        if (title !== undefined) updateData.title = title;
        if (description !== undefined) updateData.description = description;
        if (testingType !== undefined) updateData.testingType = testingType;
        if (avatar !== undefined) updateData.avatar = avatar;
        if (createdBy !== undefined) updateData.createdBy = createdBy;
        if (owner !== undefined) updateData.owner = owner;

        // Update project - using _id instead of projectId field
        const updatedProject = await ProjectModel.findByIdAndUpdate(
            projectId,
            updateData,
            { new: true }
        );

        if (!updatedProject) {
            res.status(404).json({
                success: false,
                message: 'Project not found'
            }); return;
        }
        // Response format
        const response = {
            success: true,
            message: 'Project updated successfully',
            data: updatedProject
        };

        res.status(200).json(response); return;
    } catch (error: any) {
        console.error('Update Project Error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        }); return;
    }
};

// DELETE
export const deleteProject = async (req: Request, res: Response) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            res.status(400).json({ message: "Invalid project ID" }); return;
        }

        // Find the project to be deleted
        const deleted = await ProjectModel.findByIdAndDelete(id).session(session);

        if (!deleted) {
            res.status(404).json({ message: "Project not found" }); return;
        }

        // Find all users who have this project as their current active project
        const usersWithActiveProject = await User.find({ currentProjectId: id });

        // For each affected user, find another project they belong to and set it as active
        for (const user of usersWithActiveProject) {
            // Find another project for this user
            const anotherProjectMembership = await ProjectUserModel.findOne({
                userId: user._id,
                projectId: { $ne: id } // Not equal to the deleted project
            }).sort({ createdAt: -1 }); // Get the most recently created/joined project

            // Update the user's currentProjectId
            if (anotherProjectMembership) {
                // Set another project as active
                await User.findByIdAndUpdate(
                    user._id, { currentProjectId: anotherProjectMembership.projectId },
                    { session }
                );
            } else {
                // If no other projects, set currentProjectId to null
                await User.findByIdAndUpdate(
                    user._id,
                    { currentProjectId: null },
                    { session }
                );
            }
        }

        // Delete all project user associations for this project
        await ProjectUserModel.deleteMany({ projectId: id }).session(session);

        await session.commitTransaction();

        // Prepare response with information about affected users and their new active projects
        const updatedUsersInfo = await Promise.all(usersWithActiveProject.map(async (user) => {
            const updatedUser = await User.findById(user._id).select('_id currentProjectId');
            return updatedUser ? {
                userId: updatedUser._id,
                currentProjectId: updatedUser.currentProjectId
            } : {
                userId: user._id,
                currentProjectId: null
            };
        }));

        res.status(200).json({
            success: true,
            message: "Project deleted successfully",
            affectedUsers: updatedUsersInfo
        });
    } catch (error) {
        await session.abortTransaction();
        res.status(500).json({ message: (error as Error).message });
    } finally {
        session.endSession();
    }
};

export const getUsersInProject = async (req: Request, res: Response) => {
    try {
        const projectId = req.headers['project-id'] as string;
        // Get pagination parameters from query string with defaults
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            res.status(400).json({ success: false, message: 'Invalid projectId' }); return;
        }

        // Get total count for pagination metadata
        const totalCount = await ProjectUserModel.countDocuments({ projectId, status: 'accepted' });

        // Apply pagination to the query
        const projectUsers = await ProjectUserModel.find({ projectId, status: 'accepted' })
            .skip(skip)
            .limit(limit)
            .populate({
                path: 'userId',
                model: 'User',
                select: 'name email _id role isDeleted'
            });

        const users = projectUsers.map(pu => {
            const user = pu.userId as any;
            
            // Skip if user not populated, missing, or deleted
            if (!user || user.isDeleted) return null;
            
            return {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: pu.role,
                memberId: pu.memberId,
                status: pu.status
            };
        }).filter(Boolean); // remove nulls

        // Calculate pagination metadata
        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPrevPage = page > 1;

        res.status(200).json({
            success: true,
            users,
            pagination: {
                totalCount,
                totalPages,
                currentPage: page,
                pageSize: limit,
                hasNextPage,
                hasPrevPage
            }
        }); return;
    } catch (error: any) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message }); return;
    }
};

export const usersInProjectInvitation = async (req: Request, res: Response) => {
    try {
        const projectId = req.headers['project-id'] as string;
        // Get pagination parameters from query string with defaults
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            res.status(400).json({ success: false, message: 'Invalid projectId' }); return;
        }

        // Get total count for pagination metadata
        const totalCount = await ProjectUserModel.countDocuments({ projectId });

        // Apply pagination to the query
        const projectUsers = await ProjectUserModel.find({ projectId })
            .skip(skip)
            .limit(limit)
            .populate({
                path: 'userId',
                model: 'User',
                select: 'name email _id role isDeleted'
            });

        const users = projectUsers.map(pu => {
            const user = pu.userId as any;

            // Skip if user not populated, missing, or deleted
            if (!user || user.isDeleted) return null;

            return {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: pu.role,
                memberId: pu.memberId,
                status: pu.status
            };
        }).filter(Boolean); // remove nulls

        // Calculate pagination metadata (use filtered users count for accurate pagination)
        const filteredCount = users.length;
        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPrevPage = page > 1;

        res.status(200).json({
            success: true,
            users,
            pagination: {
                totalCount: filteredCount < limit ? (page - 1) * limit + filteredCount : totalCount,
                totalPages,
                currentPage: page,
                pageSize: limit,
                hasNextPage,
                hasPrevPage
            }
        }); return;
    } catch (error: any) {
        res.status(500).json({ success: false, message: 'Server error', error: error.message }); return;
    }
};

export const getProjectWithRole = async (req: Request, res: Response) => {
    const user = (req as any).user;
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        res.status(400).json({ message: 'Invalid project ID format' }); return;
    }
    try {
        const project = await ProjectModel.findById(projectId);
        if (!project) {
            res.status(404).json({ message: 'Project not found' }); return;
        }
        const projectUser = await ProjectUserModel.findOne({
            userId: user.userId,
            projectId
        });
        if (!projectUser) {
            res.status(403).json({ message: 'Access denied: User not part of this project' }); return;
        }
        res.status(200).json({
            ...project.toObject(),
            role: projectUser.role
        }); return;
    } catch (error) {
        console.error('Error fetching project:', error);
        res.status(500).json({ message: 'Internal server error' }); return;
    }
};

export const sendProjectInvite = async (req: Request, res: Response) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const projectId = req.headers['project-id'] as string;
        const { members } = req.body;
        const FRONTEND_INVITE_URL = process.env.FRONTEND_URL || 'https://dev-testcopilot.testbuddy.io';

        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            res.status(400).json({ message: 'Invalid projectId' }); return;
        }

        const project = await ProjectModel.findById(projectId).session(session);
        if (!project) {
            res.status(404).json({ message: 'Project not found' }); return;
        }

        if (!Array.isArray(members) || members.length === 0) {
            res.status(400).json({ message: 'Members list is required' }); return;
        }

        const invitedUsers = [];

        for (const { email, role = 'member' } of members) {
            let user = await User.findOne({ email }).session(session);

            if (!user) {
                // Create new user with random password
                const randomPassword = generateStrongPassword();
                const hashedPassword = await bcrypt.hash(randomPassword, 10);

                user = new User({
                    email,
                    password: hashedPassword,
                    name: email.split('@')[0],
                    isVerified: true
                });

                await user.save({ session });

                // New user invite email
                const { subject, text, html } = generateNewUserInviteEmail(
                    email,
                    project.title,
                    randomPassword,
                    projectId,
                    user._id.toString(),
                    role,
                    FRONTEND_INVITE_URL
                );

                await sendEmail({ to: email, subject, text, html });
            } else {
                // Existing user invite email
                const { subject, text, html } = generateExistingUserInviteEmail(
                    user.name,
                    email,
                    project.title,
                    projectId,
                    user._id.toString(),
                    role,
                    FRONTEND_INVITE_URL
                );

                await sendEmail({ to: email, subject, text, html });
            }
            await ProjectUserModel.findOneAndUpdate(
                { userId: user._id, projectId },
                {
                    userId: user._id,
                    projectId,
                    role,
                    status: 'pending',
                },
                { upsert: true, new: true, session }
            );

            invitedUsers.push({ email, userId: user._id, role });
        }

        await session.commitTransaction();
        session.endSession();

        res.status(200).json({
            message: 'Invites sent successfully.',
            data: invitedUsers,
        }); return;
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.error('Error sending project invite:', error);
        res.status(500).json({ message: 'Error sending invites', error }); return;
    }
};

export const updateProjectUserRole = async (req: Request, res: Response) => {
    try {
        const projectId = req.headers['project-id'] as string;
        const { userId, role } = req.body;

        if (!['admin', 'member'].includes(role)) {
            res.status(400).json({ success: false, message: "Invalid role. Must be 'admin' or 'member'" }); return;
        }

        const updatedUser = await ProjectUserModel.findOneAndUpdate(
            { userId, projectId },
            { role },
            { new: true });
        // ).populate('userId', 'name email');

        if (!updatedUser) {
            res.status(404).json({ success: false, message: "User not found in this project" }); return;
        }

        res.status(200).json({
            success: true,
            message: "Role updated successfully",
            // data: {
            //     userId: updatedUser.userId._id,
            //     name: (updatedUser.userId as any).name,
            //     email: (updatedUser.userId as any).email,
            //     role: updatedUser.role,
            //     projectId: updatedUser.projectId,
            // },
        }); return;

    } catch (error: any) {
        console.error("Error updating role:", error);
        res.status(500).json({ success: false, message: "Server error", error: error.message }); return;
    }
};

export const removeUserFromProject = async (req: Request, res: Response) => {
    try {
        const { userId } = req.body;
        const projectId = req.headers['project-id'] as string;

        const deleted = await ProjectUserModel.findOneAndDelete({ userId, projectId });

        if (!deleted) {
            res.status(404).json({
                success: false,
                message: 'User not found in this project',
            }); return;
        }

        res.status(200).json({
            success: true,
            message: 'User removed from project successfully',
            data: {
                userId: deleted.userId,
                projectId: deleted.projectId,
            },
        }); return;

    } catch (error: any) {
        console.error('Error removing user from project:', error);
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message,
        }); return;
    }
};

export const setActiveProject = async (req: Request, res: Response) => {
    const user = (req as any).user;
    const { projectId } = req.params;
    // const projectId = req.headers['project-id'] as string;


    if (!projectId) {
        res.status(400).json({ message: 'Project ID is required' }); return;
    }

    try {
        const project = await ProjectModel.findOne({
            _id: projectId
        });

        if (!project) {
            res.status(404).json({ message: 'Project not found' }); return;
        }

        const userData = await User.findByIdAndUpdate(user.userId, {
            currentProjectId: projectId
        });

        res.status(200).json({ success: true, message: 'Active project set successfully' }); return;
    } catch (err) {
        console.error('Error setting active project:', err);
        res.status(500).json({ message: 'Internal server error' }); return;
    }
};

export const resendProjectInvite = async (req: Request, res: Response) => {
    try {
        const { projectUserId } = req.params; // actually the userId
        const { role } = req.body;
        const projectId = req.headers['project-id'] as string;

        if (!mongoose.Types.ObjectId.isValid(projectUserId) || !mongoose.Types.ObjectId.isValid(projectId)) {
            res.status(400).json({ message: 'Invalid user or project ID.' }); return;
        }

        // Step 1: Find the ProjectUser using userId and projectId
        const projectUser = await ProjectUserModel.findOne({
            userId: projectUserId,
            projectId: projectId
        })
            .populate('userId')
            .populate('projectId');

        if (!projectUser) {
            res.status(404).json({ message: 'Project invite not found.' }); return;
        }

        if (projectUser.status !== 'pending') {
            res.status(400).json({ message: 'Invite is already responded to.' }); return;
        }

        const user = projectUser.userId as any;
        const project = projectUser.projectId as any;

        const FRONTEND_INVITE_URL = process.env.FRONTEND_URL || 'https://dev-testcopilot.testbuddy.io';

        if (!user?.email) {
            res.status(400).json({ message: 'User email not found.' }); return;
        }

        // Step 2: Generate invite email content
        const { subject, text, html } = generateExistingUserInviteEmail(
            user.name,
            user.email,
            project.title,
            projectId,
            user._id.toString(),
            role,
            FRONTEND_INVITE_URL
        );
        await sendEmail({ to: user.email, subject, text, html });
        // Step 3: Send email (use your mail utility here)
        // await sendEmail(user.email, subject, text);

        res.status(200).json({ message: 'Project invite resent successfully.' }); return;
    } catch (error) {
        console.error('Error resending project invite:', error);
        res.status(500).json({ message: 'Internal server error' }); return;
    }
};
