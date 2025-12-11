import { atom } from 'jotai'

export type JiraTestCaseResponse = {
  testCaseId: string
  title: string
  preCondition: string
  steps: string[]
  expectedResult: string[]
  actualResult: string[]
  createdBy: string
  hostUrl: string
  jiraEmail: string
  jiraStoryId: string
  jiraProjectId: string
  _id: string
  lastAccessedAt: string
  createdAt: string
  updatedAt: string
  __v: number
  passFail?: string // Making this optional as it wasn't in your example
}

export type JiraTestCaseResponseArray = JiraTestCaseResponse[]

export const jiraTestCaseResponseAtom = atom<JiraTestCaseResponseArray | null>(
  null
)
