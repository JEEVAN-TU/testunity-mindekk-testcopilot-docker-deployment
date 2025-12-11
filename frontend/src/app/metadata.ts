import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'TestCopilot - AI-Powered Test Case Generation & Management Platform',
  description:
    'Generate comprehensive test cases from Figma designs, Jira tickets, screenshots, and requirements using AI. Manage test execution, track bugs, create test plans, and streamline your entire QA process with TestBuddy.',
  keywords: [
    'AI test case generation',
    'automated testing',
    'QA management',
    'test case automation',
    'Figma testing',
    'Jira integration',
    'bug tracking',
    'test execution',
    'software testing',
    'quality assurance',
    'test management platform',
  ],
  authors: [{ name: 'TestBuddy Team' }],
  creator: 'TestBuddy',
  publisher: 'TestBuddy',
  applicationName: 'TestBuddy',
  category: 'Software Testing',
  classification: 'QA Management Platform',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: 'TestBuddy - AI-Powered Test Case Generation',
    description:
      'Transform your QA process with AI-generated test cases from Figma, Jira, screenshots & requirements. Execute tests, manage bugs, and boost productivity.',
    type: 'website',
    siteName: 'TestBuddy',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TestBuddy - AI Test Case Generation Platform',
    description:
      'Generate comprehensive test cases using AI from Figma designs, Jira tickets & more. Streamline your entire QA workflow.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};
