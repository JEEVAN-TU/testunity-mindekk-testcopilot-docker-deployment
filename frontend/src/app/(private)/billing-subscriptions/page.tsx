import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import InvoiceTable from './InvoiceTable';

export default function Page() {
  return (
    <div>
      <div className="flex items-center justify-between border-b p-3">
        <div className="flex items-center gap-2">
          {/* Back Icon or X Icon */}
          <button className="rounded-full p-1 hover:bg-muted">
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <h1 className="text-md font-semibold relative">
            Billing & Subscriptions
          </h1>
        </div>
      </div>
      <Card className="w-full max-w-6xl mx-auto p-6 rounded-xl shadow-xs mt-3">
        <CardContent className="flex flex-col space-y-6">
          <div className="flex justify-between items-start">
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Current Plan</h2>

              <div className="space-y-2">
                <div className="flex gap-4">
                  <span className="text-sm font-medium text-muted-foreground w-32">
                    Plan Name
                  </span>
                  <Badge
                    variant="outline"
                    className="text-sm px-3 py-1 border border-pink-300 bg-pink-50 text-pink-600"
                  >
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                      Pro
                    </span>
                  </Badge>
                </div>

                <div className="flex gap-4">
                  <span className="text-sm font-medium text-muted-foreground w-32">
                    Renew on
                  </span>
                  <span className="text-sm text-muted-foreground">
                    [Lifetime Access] [12 January 2025]
                  </span>
                </div>

                <div className="flex gap-4">
                  <span className="text-sm font-medium text-muted-foreground w-32">
                    Billing Cycle
                  </span>
                  <span className="text-sm text-muted-foreground">
                    [N/A] [Monthly] [Yearly]
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline">Cancel Plan</Button>
              <Button variant={'secondary'} className="text-white">
                <Link href="/subscription-plan"> Change Plan</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <InvoiceTable />
    </div>
  );
}
