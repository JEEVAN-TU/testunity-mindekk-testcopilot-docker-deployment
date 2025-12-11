'use client'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { CustomSelect } from '@/components/ui/customSelect'

const options = [
  { label: 'Figma Design', value: 'GenerateTestCaseFromFigmaDesign' },
  { label: 'Screenshot', value: 'GenerateTestCaseFromScreenshot' },
  { label: 'Requirement', value: 'GenerateTestCaseFromRequirement' },
  { label: 'Website', value: 'GenerateTestCaseFromWebsite' },
  { label: 'API Collection', value: 'GenerateTestcaseFromAPICollection' },
]

export default function JiraTopBar() {
  const router = useRouter()

  const handleBack = () => {
    router.back() // Navigates to the previous page
  }

  const handleSelectChange = (value: string) => {
    console.log('Selected value:', value)
  }

  return (
    <div className="relative flex flex-col bg-white shadow-none">
      <div className="flex flex-wrap items-center justify-between p-5">
        {/* Left Side */}
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleBack}>
            <ArrowLeft />
          </Button>
          <span className="text-lg font-semibold">Generate Test Case</span>
        </div>

        {/* Middle - Select Option */}
        <div className="mt-4 w-full md:absolute md:left-1/2 md:mt-0 md:w-auto md:-translate-x-1/2">
          <CustomSelect
            options={options}
            label="Test Case Type"
            placeholder="Test Case Generation"
            onChange={handleSelectChange}
            className="w-full md:w-[350px]"
          />
        </div>
      </div>

      {/* Divider at the bottom */}
      <div className="h-px w-full bg-gray-200"></div>
    </div>
  )
}
