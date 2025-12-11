import figmaTestCasesModel from "../models/figmaTestCases.model";
// import figmaAccessHistory from "../models/figmaAccessHistory.model";

const saveFigmaTestCases = async (data: any) => {
    try {
        const savedFigmaTestCases = new figmaTestCasesModel(data);
        await savedFigmaTestCases.save();

        const populatedTestCase = await savedFigmaTestCases.populate("createdBy");

        return populatedTestCase;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

const getFigmaTestCasesByUserId = async (userId: any) => {
    try {
        const figmaTestCases = await figmaTestCasesModel.find({ createdBy: userId });
        return figmaTestCases;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

const updateFigmaTestCasesById = async (testCaseId: any, updateData: any) => {
    try {
        const savedFigmaTestCases = new figmaTestCasesModel(updateData);
        const figmaTestCases = await figmaTestCasesModel.findByIdAndUpdate(testCaseId, { $set: updateData }, { new: true, runValidators: true });
        return figmaTestCases;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

const deleteFigmaTestCasesById = async (testCaseId: any) => {
    try {
        const deletedTestCase = await figmaTestCasesModel.findOneAndDelete({
            _id: testCaseId,
            // createdBy: userId
        }); return deletedTestCase;
    } catch (error) {
        throw new Error(`Database Error: ${(error as Error).message}`);
    }
};

// const createFigmaTestHistoryByUserId = async (historyData: any) => {
//     try {
//         const savedFigmaTestCases = new figmaAccessHistory(historyData);
//         await savedFigmaTestCases.save();
//         return savedFigmaTestCases;

//         // const populatedTestCase = await savedFigmaTestCases.populate("createdBy");
//     } catch (error) {
//         throw new Error(`Database Error: ${(error as Error).message}`);
//     }
// };

export {
    saveFigmaTestCases,
    getFigmaTestCasesByUserId,
    updateFigmaTestCasesById,
    deleteFigmaTestCasesById,
    // createFigmaTestHistoryByUserId,
}