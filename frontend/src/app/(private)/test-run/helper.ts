interface EditedSuite {
  testSuiteId: string;
  selectedTestCaseIds: string[];
}

interface TestCaseObject {
  testCaseId:
    | {
        _id: string;
      }
    | string
    | null;
}

interface TestCaseEntry {
  testCaseId: TestCaseObject['testCaseId'];
}

interface RawTestSuite {
  suiteId: { _id: string } | string | null;
  testCases: TestCaseEntry[];
}
export function getRemainingDays(
  startDateString: string,
  endDateString: string
): number {
  const startDate = new Date(startDateString);
  const endDate = new Date(endDateString);

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);

  const diffInMs = endDate.getTime() - startDate.getTime();
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24));

  return diffInDays;
}

export function formatTestSuitesForEdit(
  suites: RawTestSuite[] = []
): EditedSuite[] {
  return suites
    .map((suite) => {
      const suiteId =
        typeof suite.suiteId === 'object' && suite.suiteId !== null
          ? suite.suiteId._id
          : suite.suiteId;

      const selectedTestCaseIds =
        suite.testCases
          ?.map((testCase) => {
            if (testCase.testCaseId === null) {
              return null;
            }
            return typeof testCase.testCaseId === 'object' &&
              testCase.testCaseId !== null
              ? testCase.testCaseId._id
              : testCase.testCaseId;
          })
          ?.filter((id): id is string => id !== null) ?? [];

      return {
        testSuiteId: suiteId,
        selectedTestCaseIds,
      };
    })
    .filter((suite): suite is EditedSuite => suite.testSuiteId !== null);
}
