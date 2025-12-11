import { atom } from 'jotai'

type AvatarUrls = {
  '48x48': string
  '24x24': string
  '16x16': string
  '32x32': string
}

type Project = {
  expand: string
  self: string
  id: string
  key: string
  name: string
  avatarUrls: AvatarUrls
  projectTypeKey: string
  simplified: boolean
  style: string
  isPrivate: boolean
  properties: Record<string, unknown>
  entityId: string
  uuid: string
}

export type JiraStory = {
  id: string
  self: string
  key: string
  summary?: string
  description?: string
  status?: string
}

export type ProjectsDataType = Project[]
export type JiraStoriesType = JiraStory[]

export const projectResponseAtom = atom<ProjectsDataType | null>(null)
export const selectedProjectAtom = atom<Project | null>(null)
export const jiraStoriesAtom = atom<JiraStoriesType | null>(null)

export const projectNamesAtom = atom((get) => {
  const projects = get(projectResponseAtom)
  return projects
    ? projects.map((project) => ({
        id: project.id,
        key: project.key,
        name: project.name,
      }))
    : []
})
