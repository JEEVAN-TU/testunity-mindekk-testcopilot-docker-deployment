'use client';

import Loader from '@/components/custom/loder';
import { Card, CardContent } from '@/components/ui/card';

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md bg-white rounded-lg shadow-xl">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <Loader size="small" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
