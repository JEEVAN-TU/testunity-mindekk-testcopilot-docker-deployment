'use client';

import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function TestViewTopBar({
  onExportToExcel,
  // onExportToXray,
}: {
  onExportToExcel: () => void;
  onExportToXray: () => void;
}) {
  const Router = useRouter();
  return (
    <div className="relative flex items-center justify-between bg-white p-5 shadow-none">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={() => Router.replace('/figma-frames')}
        >
          <ArrowLeft />
        </Button>
        <span className="text-lg font-semibold">Back to Frames</span>
      </div>

      <div className="flex-1"></div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onExportToExcel}>
          Export to Excel
        </Button>
        {/* <Button disabled variant="outline" onClick={onExportToXray}>
          Export to Xray
        </Button> */}
      </div>
    </div>
  );
}
