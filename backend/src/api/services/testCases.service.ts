import { TestCaseModel } from '../models/testCases.model';
import mongoose from 'mongoose';

/**
 * Find the maximum test case ID number for a project
 * Uses aggregation to properly extract and find the max numeric value
 */
export const getMaxTestCaseNumber = async (projectId: string): Promise<number> => {
    const result = await TestCaseModel.aggregate([
        {
            $match: {
                projectId: new mongoose.Types.ObjectId(projectId),
                testCaseId: { $regex: /^TC\d+$/ }
            }
        },
        {
            $project: {
                tcNumber: {
                    $toInt: {
                        $substr: ['$testCaseId', 2, -1] // Extract number after "TC"
                    }
                }
            }
        },
        {
            $sort: { tcNumber: -1 }
        },
        {
            $limit: 1
        }
    ]);

    return result.length > 0 ? result[0].tcNumber : 0;
};

/**
 * Generate a single next test case ID for a project
 */
export const generateNextTestCaseId = async (projectId: string): Promise<string> => {
    const maxNumber = await getMaxTestCaseNumber(projectId);
    const nextNumber = maxNumber + 1;
    return `TC${String(nextNumber).padStart(3, '0')}`;
};

/**
 * Generate multiple sequential test case IDs for a project
 */
export const generateNextTestCaseIds = async (
    projectId: string,
    count: number
): Promise<string[]> => {
    const maxNumber = await getMaxTestCaseNumber(projectId);
    
    const testCaseIds: string[] = [];
    for (let i = 1; i <= count; i++) {
        const nextNumber = maxNumber + i;
        testCaseIds.push(`TC${String(nextNumber).padStart(3, '0')}`);
    }

    return testCaseIds;
};
