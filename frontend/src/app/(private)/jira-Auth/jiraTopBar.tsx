'use client';
import { Button } from '@/components/ui/button';
import { CustomSelect } from '@/components/ui/customSelect';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

const options = [
  {
    label: 'Figma Design',
    value: 'GenerateTestCaseFromFigmaDesign',
  },
  { label: 'Jira', value: 'GenerateTestCaseFromJira' },
  { label: 'Screenshot', value: 'GenerateTestCaseFromScreenshot' },
  // {
  //   label: 'Requirement',
  //   value: 'GenerateTestCaseFromRequirement',
  //   disabled: true,
  // },
  // { label: 'Website', value: 'GenerateTestCaseFromWebsite', disabled: true },
  // {
  //   label: 'API Collection',
  //   value: 'GenerateTestcaseFromAPICollection',
  //   disabled: true,
  // },
];

export default function JiraTopBar() {
  const router = useRouter();

  const handleBack = () => {
    router.push('/all-test-cases');
  };

  const handleSelectChange = (value: string) => {
    if (value === 'GenerateTestCaseFromFigmaDesign') {
      router.push('/figma-auth');
    } else if (value === 'GenerateTestCaseFromJira') {
      router.push('/jira-Auth');
    } else if (value === 'GenerateTestCaseFromScreenshot') {
      router.push('/screenshot-test-generator');
    }
  };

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
            defaultValue="GenerateTestCaseFromJira"
            onChange={handleSelectChange}
            className="w-full md:w-[350px]"
          />
        </div>
      </div>

      {/* Divider at the bottom */}
      <div className="h-px w-full bg-gray-200"></div>
    </div>
  );
}
