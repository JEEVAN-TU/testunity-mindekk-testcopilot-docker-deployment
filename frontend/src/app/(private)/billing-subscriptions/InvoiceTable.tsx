'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';

const invoices = [
  {
    id: 'I-0001',
    date: '23 January 2025',
    plan: 'Pro',
    amount: '$12',
    status: 'Paid',
  },
  {
    id: 'I-0002',
    date: '23 December 2025',
    plan: 'Basic',
    amount: '$15',
    status: 'Failed',
  },
  {
    id: 'I-0003',
    date: '23 November 2025',
    plan: 'Lifetime',
    amount: '$15',
    status: 'Paid',
  },
  {
    id: 'I-0004',
    date: '23 October 2025',
    plan: 'Enterprise',
    amount: '$0',
    status: 'Pending',
  },
  {
    id: 'I-0001',
    date: '23 January 2025',
    plan: 'Pro',
    amount: '$12',
    status: 'Paid',
  },
  {
    id: 'I-0002',
    date: '23 December 2025',
    plan: 'Basic',
    amount: '$15',
    status: 'Failed',
  },
  {
    id: 'I-0003',
    date: '23 November 2025',
    plan: 'Lifetime',
    amount: '$15',
    status: 'Paid',
  },
];

const planBadgeStyle = {
  Pro: 'text-purple-700 border-purple-300 bg-purple-50',
  Basic: 'text-orange-700 border-orange-300 bg-orange-50',
  Lifetime: 'text-blue-700 border-blue-300 bg-blue-50',
  Enterprise: 'text-blue-900 border-blue-400 bg-blue-50',
};

const statusBadgeStyle = {
  Paid: 'text-green-700 bg-green-100',
  Failed: 'text-red-700 bg-red-100',
  Pending: 'text-gray-700 bg-gray-200',
};

export default function InvoiceTable() {
  return (
    <div className="rounded-xl max-w-6xl border bg-white p-2 md:p-4 mt-4 mx-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <Checkbox className="rounded" />
            </TableHead>
            <TableHead>Invoice ID</TableHead>
            <TableHead>Billing Date</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Invoices</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>
                <Checkbox className="rounded" />
              </TableCell>
              <TableCell>{invoice.id}</TableCell>
              <TableCell>{invoice.date}</TableCell>
              <TableCell>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${planBadgeStyle[invoice.plan]}`}
                >
                  <span className="mr-1 h-2 w-2 rounded-full bg-current" />
                  {invoice.plan}
                </span>
              </TableCell>
              <TableCell>{invoice.amount}</TableCell>
              <TableCell>
                <span
                  className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${statusBadgeStyle[invoice.status]}`}
                >
                  {invoice.status}
                </span>
              </TableCell>
              <TableCell>
                <Button variant="outline" className="gap-1 text-sm">
                  <Download className="h-4 w-4" /> Download
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-3">
        <Button variant="outline" className="gap-1">
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>

        <div className="flex gap-1 text-sm font-medium text-gray-600">
          {[1, 2, 3, 8, 9, 10].map((page) => (
            <Button
              key={page}
              variant={page === 1 ? 'secondary' : 'ghost'}
              className="px-3 py-1"
            >
              {page}
            </Button>
          ))}
        </div>

        <Button variant="outline" className="gap-1">
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
