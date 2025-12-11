'use client'

import { Button } from '@/components/ui/button'
import FigmaTestResultTopBar from './jiraTopBar'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Image from 'next/image'
import { useForm, Controller } from 'react-hook-form'
import { useEffect, useState } from 'react'
import { openApiRequest } from '@/utils/api-resolver/api'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useAtom } from 'jotai'
import {
  projectNamesAtom,
  jiraStoriesAtom,
  JiraStoriesType,
} from '@/context/jiraProjectAtoms/projectResponseAtom'
import Cookies from 'js-cookie'
import {
  JiraTestCaseResponseArray,
  jiraTestCaseResponseAtom,
} from '@/context/jiraProjectAtoms/jiraTestCaseResponseAtom'
import Spinner from '@/components/ui/spinner'

// Define the form data type
type JiraFormData = {
  projectId: string
  storyId: string // Changed from userEmail to storyId for clarity
}

export default function JiraSelectProjectStoriesPage() {
  const [loginLoading, setLoginLoading] = useState(false)
  const [fetchingStories, setFetchingStories] = useState(false)
  const [projectNames] = useAtom(projectNamesAtom)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_, setJiraTestCaseResponse] = useAtom(jiraTestCaseResponseAtom)
  const [stories, setStories] = useAtom(jiraStoriesAtom)

  const router = useRouter()

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<JiraFormData>({
    defaultValues: {
      projectId: '',
      storyId: '',
    },
  })

  const selectedProjectId = watch('projectId')

  useEffect(() => {
    const fetchStories = async () => {
      if (!selectedProjectId || selectedProjectId === '') return

      try {
        setFetchingStories(true)
        const jiraHostUrl = Cookies.get('jiraHostUrl')
        const jiraUserEmail = Cookies.get('jiraUserEmail')
        const jiraApiToken = Cookies.get('jiraApiToken')

        if (!jiraHostUrl || !jiraUserEmail || !jiraApiToken) {
          toast.error('Jira credentials not found. Please authenticate first.')
          return
        }

        const response = await openApiRequest<{
          data: { Stories: JiraStoriesType }
        }>({
          method: 'post',
          url: '/api/v1/jira/getJiraEpicsForProject',
          data: {
            hostUrl: jiraHostUrl,
            projectId: selectedProjectId,
            email: jiraUserEmail,
            jiraAccessToken: jiraApiToken,
          },
          headers: { 'Content-Type': 'application/json' },
        })
        console.log('Success:', response.data.data.Stories)
        if (response?.status === 200) {
          console.log('Success:', response.data.data.Stories)
          setStories(response.data.data.Stories)
        } else {
          toast.error('Failed to fetch stories')
        }
      } catch (error) {
        console.error('Failed to fetch stories:', error)
        toast.error('Failed to fetch Jira stories')
      } finally {
        setFetchingStories(false)
      }
    }

    fetchStories()
  }, [selectedProjectId, setStories])

  const onSubmit = async (data: JiraFormData) => {
    try {
      setLoginLoading(true)

      const jiraHostUrl = Cookies.get('jiraHostUrl')
      const jiraUserEmail = Cookies.get('jiraUserEmail')
      const jiraApiToken = Cookies.get('jiraApiToken')
      const userCookie = Cookies.get('user')
      const user = userCookie ? JSON.parse(userCookie) : null

      const response = await openApiRequest<{
        TestCases: JiraTestCaseResponseArray
      }>({
        method: 'post',
        url: '/api/v1/jira/generateTestCasesFromJiraStoryId',
        data: {
          jiraStoryId: data.storyId,
          hostUrl: jiraHostUrl,
          jiraProjectId: data.projectId,
          jiraEmail: jiraUserEmail,
          userId: user?._id,
          jiraAccessToken: jiraApiToken,
        },
        headers: { 'Content-Type': 'application/json' },
      })

      console.log('response', response.data.TestCases)

      if (response?.status === 200) {
        console.log('response data', response)
        setJiraTestCaseResponse(response?.data?.TestCases)
        toast.success('Test cases generated successfully!')
        router.push('/jira-test-case-result')
      }
    } catch (error) {
      console.log(error)
      toast.error('Failed to process the selected project.')
    } finally {
      setLoginLoading(false)
    }
  }
  console.log('projectNames', projectNames)
  return (
    <div>
      <FigmaTestResultTopBar />
      <div className="flex flex-1 items-start justify-center overflow-hidden px-4 pt-3">
        <Card className="w-full max-w-[90vw] rounded-2xl px-16 py-6 shadow-md">
          {/* Logo */}
          <div className="flex justify-center">
            <Image
              src="/icon/jira-icon.svg"
              width={32}
              height={32}
              alt="Figma Logo"
            />
          </div>

          {/* Header */}
          <h2 className="mb-3 text-center text-2xl font-semibold text-gray-800">
            Jira to Test Case Generator
          </h2>
          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mx-auto w-full max-w-md space-y-6"
          >
            <div>
              <label className="mb-0 block text-sm font-medium text-gray-700">
                Select Project: <span className="pl-1 text-[#7F56D9]">*</span>
              </label>
              <Controller
                name="projectId"
                control={control}
                rules={{ required: 'Project selection is required' }}
                render={({ field }) => (
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Jira Project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projectNames.length > 0 ? (
                        projectNames?.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.name} ({project.key})
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-projects" disabled>
                          No projects available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.projectId && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.projectId.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Select User Stories:{' '}
                <span className="pl-1 text-[#7F56D9]">*</span>
              </label>
              <Controller
                name="storyId"
                control={control}
                rules={{ required: 'User Story selection is required' }}
                render={({ field }) => (
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={!selectedProjectId || fetchingStories}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          fetchingStories ? (
                            <Spinner size="sm" />
                          ) : (
                            'Select User Stories'
                          )
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {stories && stories.length > 0 ? (
                        stories.map((story) => (
                          <SelectItem key={story.id} value={story.id}>
                            {story.key}{' '}
                            {story.summary ? `- ${story.summary}` : ''}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-stories" disabled>
                          {fetchingStories
                            ? 'Loading stories...'
                            : 'No stories available'}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.storyId && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.storyId.message}
                </p>
              )}
            </div>
            <div className="flex justify-center pt-4">
              <Button
                type="submit"
                variant="secondary"
                className="w-[40%] max-w-sm"
                disabled={loginLoading || fetchingStories}
              >
                {loginLoading && <Spinner size="sm" />}
                Continue to Next
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
