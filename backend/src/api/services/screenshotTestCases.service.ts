import ScreenshotTestCase from "../models/screenshotTestCases.model";

const generateNextTestCaseId = async () => {
    try {
        const latestCase = await ScreenshotTestCase
            .findOne({ testCaseId: { $regex: /^TB\d+$/ } })
            .sort({ createdAt: -1 })
            .lean();

        if (!latestCase || !latestCase.testCaseId) {
            return 'TB001'; // ← Start from TB001 if no document found
        }

        const match = latestCase.testCaseId.match(/^TB(\d+)$/);
        const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
        const padded = String(nextNumber).padStart(3, '0');

        return `TB${padded}`;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

const generateNextTestCaseIdBase = async () => {
    try {
        const latestCase = await ScreenshotTestCase
            .findOne({ testCaseId: { $regex: /^TC\d+$/ } })
            .sort({ createdAt: -1 })
            .lean();

        if (!latestCase || !latestCase.testCaseId) {
            return 'TC001'; // ← Start from TC001 if no document found
        }

        const match = latestCase.testCaseId.match(/^TC(\d+)$/);
        const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
        const padded = String(nextNumber).padStart(3, '0');

        return `TC${padded}`;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

const saveScreenshotTestCases = async (data: any) => {
    try {
        const savedScreenshotTestCase = new ScreenshotTestCase(data);
        await savedScreenshotTestCase.save();

        const populatedTestCase = await savedScreenshotTestCase.populate("createdBy");

        return populatedTestCase;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

export{
    generateNextTestCaseId,
    saveScreenshotTestCases,
    generateNextTestCaseIdBase,
}