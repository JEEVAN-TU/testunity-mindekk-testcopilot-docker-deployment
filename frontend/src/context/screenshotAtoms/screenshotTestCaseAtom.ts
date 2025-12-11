import { atom } from 'jotai'

// Define the type for a single test case
export type ScreenshotTestCase = {
  testCaseId: string
  title: string
  preCondition: string
  steps: string[]
  expectedResult: string[]
  actualResult: string[]
  passFail: string
  createdBy: string
  screenshotUrl: string
  _id: string
  createdAt: string
  updatedAt: string
  __v: number
}

// Define the type for the projects array
export type ScreenshotTestCaseArray = ScreenshotTestCase[]

// Define the type for the entire response
export type ScreenshotTestCaseResponse = {
  testCases: ScreenshotTestCaseArray
}

// Create an atom with an initial empty state
const initialState: ScreenshotTestCaseResponse = {
  testCases: [],
}

// Create the atom
export const screenshotTestCaseAtom =
  atom<ScreenshotTestCaseResponse>(initialState)

// Create a selector atom to get just the projects array
export const screenshotProjectsAtom = atom(
  (get) => get(screenshotTestCaseAtom).testCases
)

// Create a selector atom to get a specific test case by ID
export const getScreenshotTestCaseByIdAtom = atom(
  null as string | null,
  (get, set, testCaseId: string) => {
    const projects = get(screenshotProjectsAtom)
    return projects.find((testCases) => testCases._id === testCaseId) || null
  }
)
