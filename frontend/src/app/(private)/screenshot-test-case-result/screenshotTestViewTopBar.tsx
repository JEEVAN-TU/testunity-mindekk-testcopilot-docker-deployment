'use client'

import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function ScreenshotTestViewTopBar({
  onExportToExcel,
  onExportToXray,
}: {
  onExportToExcel: () => void
  onExportToXray: () => void
}) {
  const Router = useRouter()
  return (
    <div className="relative flex items-center justify-between bg-white p-5 shadow-none">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={() => Router.replace('/screenshot-test-generator')}
        >
          <ArrowLeft />
        </Button>
        <span className="text-lg font-semibold">
          Back to Screenshot Test Generator
        </span>
      </div>

      <div className="flex-1"></div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onExportToExcel}>
          Export to Excel
        </Button>
        <Button variant="secondary" onClick={onExportToXray}>
          Export to Xray
        </Button>
      </div>
    </div>
  )
}
