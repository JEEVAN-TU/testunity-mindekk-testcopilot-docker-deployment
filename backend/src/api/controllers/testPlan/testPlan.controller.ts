

import { Request, Response } from "express";
import TestPlanModel from "../../models/testPlan.model";
import TestRunModel from "../../models/testRun.model";
import mongoose from "mongoose";

const generateNextTestPlanId = async (projectId: string) => {
    try {
        const latestTestPlan = await TestPlanModel.findOne({
            projectId,
            testPlanId: { $regex: /^TP\d+$/ }
        })
            .sort({ createdAt: -1 })
            .lean();

        if (!latestTestPlan || !latestTestPlan.testPlanId) {
            return 'TP001'; // Start from TP001 if no test plan exists for this project
        }

        const match = latestTestPlan.testPlanId.match(/^TP(\d+)$/);
        const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
        const padded = String(nextNumber).padStart(3, '0');

        return `TP${padded}`;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

export const createTestPlan = async (req: Request, res: Response) => {
    try {
        const { title, description, startDate, endDate, tags, status, attachments, createdBy } = req.body;
        const projectId = req.headers['project-id'] as string;

        const testPlanId = await generateNextTestPlanId(projectId);

        if (!title || !startDate || !endDate || !createdBy) {
            res.status(400).json({ message: "title, startDate, endDate, and createdBy are required" });
            ;
        }
        let dataToSave = {
            testPlanId, title, description, startDate, endDate, tags, status, attachments, createdBy, projectId
        }
        const testPlan = await TestPlanModel.create(dataToSave);
        res.status(200).json({ success: true, data: testPlan });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getAllTestPlans = async (req: Request, res: Response) => {
    try {
        const userId = req.params.userId;
        const { status } = req.query;
        const projectId = req.headers['project-id'] as string;

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const query: any = {};
        if (status) {
            query.status = status; // e.g., 'active', 'draft', 'archived'
        }
        if (projectId) {
            query.projectId = projectId;
        }

        const total = await TestPlanModel.countDocuments();
        const testPlans = await TestPlanModel.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("createdBy", "name email"); // Optional: populate creator info

        res.json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalItems: total,
            data: testPlans,
        });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};


export const getTestPlanById = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.query;
        const testPlan = await TestPlanModel.findById(req.params.id).populate("createdBy", "name email");
        if (!testPlan) {
            res.status(404).json({ message: "Test Plan not found" });;
        }
        res.status(200).json({ success: true, data: testPlan });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// export const updateTestPlan = async (req: Request, res: Response) => {
//     try {
//         const updated = await TestPlanModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
//         if (!updated) {
//             res.status(404).json({ message: "Test Plan not found" });
//         }
//         res.status(200).json({ success: true, data: updated });
//     } catch (error: any) {
//         res.status(500).json({ success: false, message: error.message });
//     }
// };

export const updateTestPlan = async (req: Request, res: Response) => {
    try {
        const {
            title,
            startDate,
            endDate,
            description,
            tags,
            files,
            attachments,
            //   status,
            //   createdBy,
        } = req.body;

        const updateData = {
            title,
            startDate,
            endDate,
            description,
            tags,
            files,
            attachments,
            //   status,
            //   createdBy,
        };

        const updated = await TestPlanModel.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        );

        if (!updated) {
            res
                .status(404)
                .json({ success: false, message: "Test Plan not found" });
            return;
        }

        res.status(200).json({ success: true, data: updated }); return;
    } catch (error: any) {
        console.error("Error updating test plan:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        }); return;
    }
};



export const deleteTestPlan = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.query;
        const deleted = await TestPlanModel.findByIdAndDelete(req.params.id);
        if (!deleted) {
            res.status(404).json({ message: "Test Plan not found" });
        }
        res.status(200).json({ success: true, message: "Test Plan deleted" });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const startTestPlan = async (req: Request, res: Response) => {
    try {
        const { testPlanId } = req.params;
        const { startDate, endDate } = req.body;
        const testPlan = await TestPlanModel.findById(testPlanId);
        if (!testPlan) {
            res.status(404).json({
                success: false,
                message: "Test plan not found"
            }); return;
        }

        testPlan.status = "active";
        testPlan.startDate = startDate;
        testPlan.endDate = endDate;

        await testPlan.save();

        res.json({ success: true, message: "Test plan started", testPlan });
    } catch (error) {
        console.error("Error starting test plan:", error);
        res.status(500).json({ message: "Server error", error });
    }
};

export const endTestPlan = async (req: Request, res: Response) => {
    try {
        const { testPlanId } = req.params;
        const { startDate, endDate } = req.body;
        const testPlan = await TestPlanModel.findById(testPlanId);
        if (!testPlan) {
            res.status(404).json({
                success: false,
                message: "Test plan not found"
            }); return
        }
        testPlan.status = "completed";
        testPlan.startDate = startDate;
        testPlan.endDate = endDate;

        await testPlan.save();

        res.json({ success: true, message: "Test plan ended", testPlan });
    } catch (error) {
        console.error("Error ending test plan:", error);
        res.status(500).json({ message: "Server error", error });
    }
};

export const getFilteredTestPlans = async (req: Request, res: Response) => {
    try {
        const {
            createdBy,
            tags,
            createdTime,
            daysLeft,
            overdueDays,
            page = 1,
            limit = 10,
            customStart,
            customEnd,
            status,
            search,
            testPlanId,
        } = req.query;
        const projectId = req.headers['project-id'] as string;

        const query: any = {};
        // filter by project id
        if (projectId) {
            query.projectId = projectId;
        }
        if (createdBy) {
            query.createdBy = createdBy;
        }
        if (status) {
            query.status = status;
        }
        if (testPlanId) {
            query._id = testPlanId;
        }
        // Filter by tags
        if (tags) {
            const tagsArray = (tags as string).split(",");
            query.tags = { $in: tagsArray };
        }
        // Created time filter
        if (createdTime) {
            const now = new Date();
            const createdAt = new Date();
            switch (createdTime) {
                case "last24hrs":
                    createdAt.setHours(createdAt.getHours() - 24);
                    break;
                case "week":
                    createdAt.setDate(createdAt.getDate() - 7);
                    break;
                case "month":
                    createdAt.setMonth(createdAt.getMonth() - 1);
                    break;
                case "year":
                    createdAt.setFullYear(createdAt.getFullYear() - 1);
                    break;
            }
            query.createdAt = { $gte: createdAt, $lte: now };
        }
        if (daysLeft) {
            const days = parseInt(daysLeft as string);
            if (!isNaN(days)) {
                const now = new Date();
                now.setHours(0, 0, 0, 0); // Today at 12:00 AM

                // For "Less than X days" filter
                const maxDate = new Date(now);
                maxDate.setDate(maxDate.getDate() + days - 1);  // Subtract 1 day to exclude the boundary
                maxDate.setHours(23, 59, 59, 999);
                
                // Set the query to find test plans that end between now and maxDate
                query.endDate = {
                    $gte: now,      // Start from now
                    $lte: maxDate   // End at now + days - 1 (to exclude the boundary)
                };

                // Only show active plans
                query.status = "active";
                
                console.log(`Filtering for test plans ending between ${now} and ${maxDate}`);
            }
        }
        // Overdue days filter
        if (overdueDays) {
            const now = new Date();

            switch (overdueDays) {
                case "0":
                    // Not overdue (future end dates)
                    query.endDate = { $gte: now };
                    break;
                case "1":
                    // Exactly 1 day overdue
                    const start1 = new Date();
                    start1.setDate(start1.getDate() - 1);
                    start1.setHours(0, 0, 0, 0);

                    const end1 = new Date(start1);
                    end1.setHours(23, 59, 59, 999);

                    query.endDate = { $gte: start1, $lte: end1 };
                    break;
                case "3":
                    // 1 to 3 days overdue
                    const start3 = new Date();
                    start3.setDate(start3.getDate() - 3);
                    start3.setHours(0, 0, 0, 0);

                    const end3 = new Date();
                    end3.setDate(end3.getDate() - 1);
                    end3.setHours(23, 59, 59, 999);

                    query.endDate = { $gte: start3, $lte: end3 };
                    break;
                case "7":
                    // 1 to 7 days overdue
                    const start7 = new Date();
                    start7.setDate(start7.getDate() - 7);
                    start7.setHours(0, 0, 0, 0);

                    const end7 = new Date();
                    end7.setDate(end7.getDate() - 1);
                    end7.setHours(23, 59, 59, 999);

                    query.endDate = { $gte: start7, $lte: end7 };
                    break;
                case "14":
                    // More than 14 days overdue
                    const olderThan14 = new Date();
                    olderThan14.setDate(olderThan14.getDate() - 14);
                    olderThan14.setHours(0, 0, 0, 0);

                    query.endDate = { $lt: olderThan14 };
                    break;
                default:
                    // Generic fallback: anything in the past
                    query.endDate = { $lt: now };
                    break;
            }

            // Assuming only active test plans are considered for overdue
            query.status = "active";
        }

        if (customStart && customEnd) {
            const start = new Date(customStart as string);
            const end = new Date(customEnd as string);
            if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
                query.createdAt = { $gte: start, $lt: end }; // Make end exclusive
            }
        }
        // 4. Search functionality (NEW)
        if (search) {
            const searchQuery = search.toString().trim();
            if (searchQuery) {
                query.$or = [ // Search in multiple fields
                    { title: { $regex: searchQuery, $options: "i" } }, // Case-insensitive
                    { testPlanId: { $regex: searchQuery, $options: "i" } },
                    // Add more fields if needed (e.g., `tags`, `createdBy`)
                ];
            }
        }
        const pageNumber = parseInt(page as string);
        const pageSize = parseInt(limit as string);
        const total = await TestPlanModel.countDocuments(query);
        const plans = await TestPlanModel.find(query)
            .populate("createdBy", "name email")
            .skip((pageNumber - 1) * pageSize)
            .limit(pageSize)
            .sort({ createdAt: -1 });


        const testPlanIds = plans.map(plan => plan._id);
        // Aggregate test run stats grouped by testPlanId
        const testRunStats = await TestRunModel.aggregate([
            { $match: { testPlanId: { $in: testPlanIds } } },
            {
                $group: {
                    _id: "$testPlanId",
                    total: { $sum: 1 },
                    completed: {
                        $sum: {
                            $cond: [{ $eq: ["$state", "completed"] }, 1, 0]
                        }
                    }
                }
            }
        ]);

        // Map test run stats by testPlanId for quick lookup
        const statsMap = new Map<string, { total: number; completed: number }>();
        testRunStats.forEach(stat => {
            statsMap.set(stat._id.toString(), {
                total: stat.total,
                completed: stat.completed
            });
        });

        // Attach progress to each test plan
        const plansWithProgress = plans.map(plan => {
            const planId = plan.id.toString();
            const stats = statsMap.get(planId) || { total: 0, completed: 0 };
            const progress =
                stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

            return {
                ...plan.toObject(),
                progress,
                testRunStats: stats
            };
        });


        res.json({
            success: true,
            // data: plans,
            data: plansWithProgress,
            pagination: {
                total,
                page: pageNumber,
                limit: pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
        });
    } catch (error) {
        console.error("Error fetching filtered test plans:", error);
        res.status(500).json({ message: "Server Error", error });
    }
};

export const searchTestPlans = async (req: Request, res: Response) => {
    try {
        const { q, projectId } = req.query;

        if (!q || typeof q !== 'string') {
            res.status(400).json({ message: 'Search query (q) is required.' }); return;
        }

        const regex = new RegExp(q, 'i'); // case-insensitive regex

        const results = await TestPlanModel.find({
            $or: [
                { testPlanId: { $regex: regex } },
                { title: { $regex: regex } },
            ],
        });

        res.status(200).json(results);
    } catch (error) {
        res.status(500).json({ message: (error as Error).message });
    }
};


export const assignTestRunsToTestPlan = async (req: Request, res: Response) => {
    try {
        const { testPlanId } = req.params;
        const { testRunIds } = req.body;
        const { projectId } = req.query;
        // 1. Validate inputs
        if (!mongoose.isValidObjectId(testPlanId)) {
            res.status(400).json({
                success: false,
                message: "Invalid Test Plan ID format"
            }); return
        }

        if (!Array.isArray(testRunIds) || testRunIds.length === 0) {
            res.status(400).json({
                success: false,
                message: "testRunIds must be a non-empty array"
            }); return
        }

        // 2. Convert and validate all IDs
        const objectIds = [];
        const invalidIds = [];

        for (const id of testRunIds) {
            if (mongoose.isValidObjectId(id)) {
                objectIds.push(new mongoose.Types.ObjectId(id));
            } else {
                invalidIds.push(id);
            }
        }

        if (invalidIds.length > 0) {
            res.status(400).json({
                success: false,
                message: "Some TestRun IDs are invalid",
                invalidIds
            }); return
        }

        // 3. Verify test plan exists
        const testPlan = await TestPlanModel.findById(testPlanId);
        if (!testPlan) {
            res.status(404).json({
                success: false,
                message: "Test Plan not found"
            }); return
        }

        // 4. Debug: Check existing test runs before update
        const existingTestRuns = await TestRunModel.find({
            _id: { $in: objectIds }
        }).select('_id testPlanId');

        // console.log('Existing test runs:', existingTestRuns);

        // 5. Perform the update
        const updateResult = await TestRunModel.updateMany(
            { _id: { $in: objectIds } },
            { $set: { testPlanId: testPlan._id } }
        );

        // console.log('Update result:', updateResult);

        // 6. Verify the update
        const updatedTestRuns = await TestRunModel.find({
            _id: { $in: objectIds }
        }).select('_id testPlanId');

        // console.log('Updated test runs:', updatedTestRuns);

        if (updateResult.matchedCount === 0) {
            res.status(404).json({
                success: false,
                message: "No matching test runs found",
                debug: {
                    attemptedUpdate: objectIds,
                    existingTestRuns
                }
            }); return
        }

        res.status(200).json({
            success: true,
            message: `Updated ${updateResult.modifiedCount} of ${updateResult.matchedCount} matched test runs`,
            details: {
                matchedCount: updateResult.matchedCount,
                modifiedCount: updateResult.modifiedCount,
                updatedIds: updatedTestRuns.map(run => run._id)
            }
        }); return

    } catch (error) {
        console.error('Update error:', error);
        res.status(500).json({
            success: false,
            message: "Update failed",
            error: error instanceof Error ? error.message : 'Unknown error'
        }); return;
    }
};

export const removeTestRunFromTestPlan = async (req: Request, res: Response) => {
    try {
        const { testPlanId, testRunId } = req.params;

        console.log('🗑️ Remove test run from test plan:', { testPlanId, testRunId });

        // Validate inputs
        if (!mongoose.isValidObjectId(testPlanId)) {
            res.status(400).json({
                success: false,
                message: "Invalid Test Plan ID format"
            }); return;
        }

        if (!mongoose.isValidObjectId(testRunId)) {
            res.status(400).json({
                success: false,
                message: "Invalid Test Run ID format"
            }); return;
        }

        // Verify test plan exists
        const testPlan = await TestPlanModel.findById(testPlanId);
        if (!testPlan) {
            res.status(404).json({
                success: false,
                message: "Test Plan not found"
            }); return;
        }

        // Verify test run exists
        const testRun = await TestRunModel.findById(testRunId);
        if (!testRun) {
            res.status(404).json({
                success: false,
                message: "Test Run not found"
            }); return;
        }

        // Remove the testPlanId from the test run (unlink it)
        const updateResult = await TestRunModel.findByIdAndUpdate(
            testRunId,
            { $unset: { testPlanId: "" } },
            { new: true }
        );

        console.log('✅ Test run removed from test plan successfully');

        res.status(200).json({
            success: true,
            message: "Test run removed from test plan successfully",
            data: updateResult
        });

    } catch (error) {
        console.error('❌ Error removing test run from test plan:', error);
        res.status(500).json({
            success: false,
            message: "Internal server error while removing test run",
            error: (error as Error).message
        }); return;
    }
};

export const getTestPlanProgress = async (req: Request, res: Response) => {
    const { testPlanId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(testPlanId)) {
        res.status(400).json({ error: 'Invalid testPlanId' }); return;
    }

    try {
        const totalTestRuns = await TestRunModel.countDocuments({ testPlanId });

        if (totalTestRuns === 0) {
            res.status(200).json({ progress: 0, message: 'No test runs found for this test plan.' }); return;
        }

        const completedRuns = await TestRunModel.countDocuments({
            testPlanId,
            state: 'completed',
        });

        const progress = parseFloat(((completedRuns / totalTestRuns) * 100).toFixed(2));

        res.status(200).json({
            progress,
            completedRuns,
            totalTestRuns,
        }); return;
    } catch (error) {
        console.error('Error calculating test plan progress:', error);
        res.status(500).json({ error: 'Internal Server Error' }); return;
    }
};

export const getAllTestPlansForTestRun = async (req: Request, res: Response) => {
    try {
        const projectId = req.headers['project-id'] as string;

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const skip = (page - 1) * limit;

        const query: any = {};
        if (projectId) {
            query.projectId = projectId;
        }

        const total = await TestPlanModel.countDocuments();
        const testPlans = await TestPlanModel.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)

        const responseData = testPlans.map(plan => ({
            testPlanId: plan._id,
            testPlanName: plan.title
        }));

        res.json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(total / limit),
            totalItems: total,
            data: responseData,
        });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
};