'use client'

import { Button } from '@/components/ui/button'
import JiraTopBar from './jiraTopBar'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import Image from 'next/image'
import { useForm, Controller } from 'react-hook-form'
import { useState } from 'react'
import { openApiRequest } from '@/utils/api-resolver/api'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useAtom } from 'jotai'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  projectResponseAtom,
  ProjectsDataType,
} from '@/context/jiraProjectAtoms/projectResponseAtom'
import Cookies from 'js-cookie'
import Spinner from '@/components/ui/spinner'

type jiraFormData = {
  hostUrl: string
  email: string
  jiraAccessToken: string
}

export default function JiraAuth() {
  const [LoginLoading, setLoginLoading] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_, setProjects] = useAtom(projectResponseAtom)
  const router = useRouter()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<jiraFormData>({
    defaultValues: {
      hostUrl: '',
      email: '',
      jiraAccessToken: '',
    },
  })

  const onSubmit = async (data: jiraFormData) => {
    try {
      setLoginLoading(true)
      const response = await openApiRequest<{
        data: { projects: ProjectsDataType }
      }>({
        method: 'post',
        url: '/api/v1/jira/getJiraProjects',
        data: { ...data },
        headers: { 'Content-Type': 'application/json' },
      })

      if (response?.status === 200) {
        console.log(response.data.data.projects)
        setProjects(response.data.data.projects)

        Cookies.set('jiraHostUrl', data?.hostUrl, { expires: 7 })
        Cookies.set('jiraUserEmail', data?.email, { expires: 7 })
        Cookies.set('jiraApiToken', data?.jiraAccessToken, { expires: 7 })

        router.push('/jira-select-project-stories')
        toast.success('Successfully fetched Jira projects')
      } else {
        toast.error('Something went wrong with the request')
      }
    } catch (error) {
      console.log(error)
    } finally {
      setLoginLoading(false)
    }
  }

  return (
    <div>
      <JiraTopBar />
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
          <p className="mb-6 text-center text-sm text-gray-600">
            Connect your JIRA account to generate test cases from your stories
          </p>


          {/* Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="mx-auto w-full max-w-md space-y-6"
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  Jira Host URL
                </label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-gray-400 hover:text-gray-600">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[300px] p-3 text-sm">
                      <p>Enter your JIRA instance URL. For example: https://your-domain.atlassian.net</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span className="text-[#7F56D9]">*</span>
              </div>
              <Controller
                name="hostUrl"
                control={control}
                rules={{ required: 'File Key is required' }}
                render={({ field }) => (
                  <Input
                    type="text"
                    placeholder="Enter Host URL"
                    className="w-full"
                    {...field}
                  />
                )}
              />
              {errors.hostUrl && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.hostUrl.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  JIRA Email Address
                </label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-gray-400 hover:text-gray-600">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[300px] p-3 text-sm">
                      <p>Enter the email address you use to log in to your JIRA account.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span className="text-[#7F56D9]">*</span>
              </div>
              <Controller
                name="email"
                control={control}
                rules={{ required: 'File Key is required' }}
                render={({ field }) => (
                  <Input
                    type="text"
                    placeholder="Enter User Email"
                    className="w-full"
                    {...field}
                  />
                )}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  API Token
                </label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-gray-400 hover:text-gray-600">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[300px] p-3 text-sm">
                      <p>Get your API token from <a href="https://id.atlassian.com/manage-profile/security" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Atlassian Account Settings</a> under &quot;Security&quot; &gt; &quot;API tokens&quot;</p>
                      <ol className="list-decimal pl-5 mt-2 space-y-1">
                        <li>Click &quot;Create API token&quot;</li>
                        <li>Give it a name and click &quot;Create&quot;</li>
                        <li>Copy the token (you won&apos;t see it again)</li>
                      </ol>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span className="text-[#7F56D9]">*</span>
              </div>
              <Controller
                name="jiraAccessToken"
                control={control}
                rules={{ required: 'File Key is required' }}
                render={({ field }) => (
                  <Input
                    type="text"
                    placeholder="Enter Api Token"
                    className="w-full"
                    {...field}
                  />
                )}
              />
              {errors.jiraAccessToken && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.jiraAccessToken.message}
                </p>
              )}
            </div>

            <div className="flex justify-center pt-4">
              <Button
                type="submit"
                variant="secondary"
                className="w-[40%] max-w-sm"
              >
                {LoginLoading && <Spinner size="sm" />}
                Continue to Next
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
