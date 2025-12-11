'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import DeleteModal from './deleteModal';
import TableMenu from './issuesTableMenu';

const IssueTable = () => {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<number[]>([]); // store selected row indices for current page
  const headerCheckboxRef = useRef<HTMLInputElement>(null);
  // ...existing code...
  const router = useRouter();

  const itemsPerPage = 5; // Show 5 issues per page

  // Mock Data (imagine it's from API)
  const allIssues = Array.from({ length: 28 }, (_, i) => ({
    id: `D-${123456 + i}`,
    title: `Issue number ${i + 1} - Verify that users cannot submit the form without filling in all required fields`,
    milestone: ['Release 1.0', 'Release 1.1', 'Release 2.0'][i % 3],
    reportedBy: ['Ravikant', 'John', 'Priya'][i % 3],
    assignee: ['Ranjan', 'Ankit', 'Sneha'][i % 3],
    createdOn: `14/0${(i % 9) + 1}/2025`,
    severity: ['Blocker', 'Critical', 'Major', 'Minor'][i % 4],
    status: ['Open', 'Closed', 'In Progress'][i % 3],
    testCase: `TC-${String(i + 1).padStart(4, '0')}`,
  }));

  // Filter by search
  const filteredIssues = allIssues.filter((issue) =>
    issue.title.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination Logic
  const totalPages = Math.ceil(filteredIssues.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedIssues = filteredIssues.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Set indeterminate state after paginatedIssues is defined
  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate =
        selected.length > 0 && selected.length < paginatedIssues.length;
    }
  }, [selected, paginatedIssues.length]);

  // Status
  const [openRowId, setOpenRowId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<Record<string, string>>(
    {}
  );

  // Severity

  const [openRowIdSeverity, setOpenRowIdSeverity] = useState<string | null>(
    null
  );
  const [selectedStatusSeverity, setSelectedStatusSeverity] = useState<
    Record<string, string>
  >({});

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Search + Filter */}
      <div className="flex items-center gap-2 w-full mb-4">
        <div className="relative flex items-center w-full">
          <Image
            src="/icon/search-lg.svg"
            alt="Search"
            className="absolute left-3 text-gray-400"
            width={20}
            height={20}
          />
          <input
            type="text"
            placeholder="Search issue/defects"
            className="border bg-white border-gray-300 rounded-md pl-10 pr-4 py-2 w-full outline-none focus:ring-1 focus:ring-gray-200 placeholder:font-normal placeholder:text-base placeholder:text-[#717680]"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1); // Reset to page 1 on search
            }}
          />
        </div>
        <button className="border-1 border-[#D5D7DA] text-[#414651] font-semibold text-md rounded-md px-4 py-2 bg-white hover:bg-gray-100 cursor-pointer">
          Filter
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow border-1 border-gray-200 overflow-visible">
        <table className="min-w-full divide-y divide-gray-200 overflow-visible">
          <thead className="bg-gray-50 border-b">
            <tr className="text-left text-[#717680] text-xs">
              <th className="px-3 py-2">
                <input
                  type="checkbox"
                  className="custom-checkbox"
                  ref={headerCheckboxRef}
                  checked={
                    selected.length === paginatedIssues.length &&
                    paginatedIssues.length > 0
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelected(paginatedIssues.map((_, idx) => idx));
                    } else {
                      setSelected([]);
                    }
                  }}
                />
              </th>
              <style jsx>{`
                .custom-checkbox {
                  appearance: none;
                  -webkit-appearance: none;
                  width: 16px;
                  height: 16px;
                  border: 1px solid #d5d7da;
                  border-radius: 4px;
                  outline: none;
                  cursor: pointer;
                  position: relative;
                  background: #fff;
                  transition: border-color 0.2s;
                }
                .custom-checkbox:checked {
                  border-color: #7f56d9;
                  background-color: #7f56d9;
                  background-image: url("data:image/svg+xml,%3Csvg width='12' height='10' viewBox='0 0 12 10' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 5.5L4.5 9L11 1' stroke='%23FFFFFF' stroke-width='2'/%3E%3C/svg%3E");
                  background-repeat: no-repeat;
                  background-position: center;
                }
              `}</style>
              {/* Add */}
              <th className="px-3 py-2">Issue ID</th>
              <th className="px-3 py-2">Issue Title</th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Milestone{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>{' '}
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Reported by{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Assignee{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Created on{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Severity{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Status{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2">
                <span className="flex items-center gap-1">
                  Test Case{' '}
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-icon"
                    width={11}
                    height={11}
                  />
                </span>
              </th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedIssues.map((issue, idx) => (
              <tr
                key={issue.id}
                className="border-b border-gray-100 hover:bg-gray-50 relative"
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    className="custom-checkbox"
                    checked={selected.includes(idx)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelected([...selected, idx]);
                      } else {
                        setSelected(selected.filter((i) => i !== idx));
                      }
                    }}
                  />
                </td>
                {/* Custom checkbox styles */}
                <style jsx>{`
                  .custom-checkbox {
                    appearance: none;
                    -webkit-appearance: none;
                    width: 16px;
                    height: 16px;
                    border: 1px solid #d5d7da;
                    border-radius: 4px;
                    outline: none;
                    cursor: pointer;
                    position: relative;
                    background: #fff;
                    transition: border-color 0.2s;
                  }
                  .custom-checkbox:checked {
                    border-color: #7f56d9;
                    background-color: #7f56d9;
                    background-image: url("data:image/svg+xml,%3Csvg width='12' height='10' viewBox='0 0 12 10' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 5.5L4.5 9L11 1' stroke='%23FFFFFF' stroke-width='2'/%3E%3C/svg%3E");
                    background-repeat: no-repeat;
                    background-position: center;
                  }
                `}</style>
                <td
                  className="px-3 py-2 hover:text-[#7F56D9] hover:cursor-pointer hover:underline text-[#535862] font-normal text-sm"
                  onClick={() => router.push(`/issues-list/${issue.id}`)}
                >
                  {issue.id}
                </td>
                <td
                  className="px-3 py-2 hover:text-[#7F56D9] hover:cursor-pointer hover:underline text-[#535862] font-normal text-sm"
                  title={issue.title}
                  onClick={() => router.push(`/issues-list/${issue.id}`)}
                >
                  {issue.title.length > 30
                    ? issue.title.slice(0, 30) + '...'
                    : issue.title}
                </td>
                <td className="px-3 py-2 text-[#535862] font-normal text-sm">
                  {issue.milestone}
                </td>
                <td className="px-3 py-2 text-[#535862] font-normal text-sm">
                  {issue.reportedBy}
                </td>
                <td className="px-3 py-2 text-[#535862] font-normal text-sm">
                  {issue.assignee}
                </td>
                <td className="px-3 py-2 text-[#535862] font-normal text-sm">
                  {issue.createdOn}
                </td>
                {/* Severity */}
                <td className="px-3 py-2 relative">
                  <div className="relative inline-block">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenRowIdSeverity(
                          openRowIdSeverity === issue.id ? null : issue.id
                        )
                      }
                      className="flex items-center justify-between gap-1 rounded-full px-2 py-0.5 text-[#535862] text-sm font-normal"
                    >
                      {selectedStatusSeverity[issue.id] || issue.severity}
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`w-3 h-3 transition-transform text-[#A4A7AE] ${
                          openRowIdSeverity === issue.id
                            ? 'rotate-180'
                            : 'rotate-0'
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {openRowIdSeverity === issue.id && (
                      <div className="absolute right-0 mt-1 w-auto min-w-max bg-white border border-gray-200 rounded-lg shadow-md z-10">
                        {['Blocker', 'Critical', 'Major', 'Minor'].map(
                          (severity) => (
                            <div
                              key={severity}
                              onClick={() => {
                                setSelectedStatusSeverity((prev) => ({
                                  ...prev,
                                  [issue.id]: severity,
                                }));
                                setOpenRowIdSeverity(null);
                              }}
                              className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-[#535862] text-sm font-normal"
                            >
                              {severity}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </td>
                {/* Status */}
                <td
                  className="px-3 py-2 relative"
                  style={{ overflow: 'visible' }}
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenRowId(openRowId === issue.id ? null : issue.id);
                      }}
                      className="flex items-center justify-between gap-1 border border-orange-300 rounded-full px-2 py-0.5 text-[#B93815] bg-orange-50 text-sm font-medium"
                    >
                      {selectedStatus[issue.id] || issue.status}
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`w-3 h-3 transition-transform text-[#EF6820] ${
                          openRowId === issue.id ? 'rotate-180' : 'rotate-0'
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {openRowId === issue.id && (
                      <div
                        className="absolute left-0 z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg"
                        style={{
                          minWidth: '120px',
                          // Position below the button with a small gap
                          top: '100%',
                          // Ensure it stays within viewport
                          maxHeight: 'calc(100vh - 32px)',
                          overflowY: 'auto',
                        }}
                      >
                        {['Open', 'Closed', 'In Progress'].map((status) => (
                          <div
                            key={status}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedStatus((prev) => ({
                                ...prev,
                                [issue.id]: status,
                              }));
                              setOpenRowId(null);
                            }}
                            className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-[#B93815] text-sm font-medium whitespace-nowrap"
                          >
                            {status}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {openRowId === issue.id && (
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setOpenRowId(null)}
                    />
                  )}
                </td>

                <td className="px-3 py-2 text-[#535862] font-normal text-sm underline">
                  {issue.testCase}
                </td>
                <TableMenu issue={issue} onDelete={() => setShowModal(true)} />
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="flex items-center justify-between rounded-bl-lg rounded-br-lg px-4 py-2 border-t border-gray-200 bg-white">
          <button
            className="flex gap-2 items-center px-3 py-2 text-sm border-1 border-[#D5D7DA] rounded-md bg-white shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs)] cursor-pointer"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            <Image
              src="/icon/arrow-left.svg"
              alt="prev"
              width={12}
              height={12}
            />
            <span className="text-[#414651] font-semibold text-sm">
              Previous
            </span>
          </button>

          <div className="flex gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                className={`px-3 py-1 text-sm text-[#252B37] rounded-md ${
                  currentPage === num
                    ? 'bg-[#FAFAFA]'
                    : 'bg-white hover:bg-[#FAFAFA]'
                }`}
                onClick={() => setCurrentPage(num)}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            className="flex gap-2 items-center px-3 py-2 text-sm border-1 border-[#D5D7DA] rounded-md bg-white shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs)] cursor-pointer"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            <span className="text-[#414651] font-semibold text-sm">Next</span>
            <Image
              src="/icon/arrow-right.svg"
              alt="next"
              width={16}
              height={16}
            />
          </button>
        </div>
      </div>

      {/* Global Modal */}
      {showModal && (
        <DeleteModal
          onClose={() => setShowModal(false)}
          onConfirm={() => {
            setShowModal(false);
            console.log('Defect deleted');
          }}
        />
      )}
    </div>
  );
};

export default IssueTable;
