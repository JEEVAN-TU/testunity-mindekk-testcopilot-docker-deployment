import Image from 'next/image';
import { useRef, useState } from 'react';

const RightPanel = () => {
  // Attachments
  const [attachments, setAttachments] = useState([
    { id: 1, name: 'Tech design requirements.pdf', icon: '/icon/page.svg' },
    { id: 2, name: 'API Documentation.docx', icon: '/icon/page.svg' },
  ]);

  //   Delete attachment logic
  const handleDelete = (id) => {
    setAttachments((prev) => prev.filter((file) => file.id !== id));
  };

  //   file upload logic
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click(); // optional chaining avoids null errors
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return; // Safeguard for null

    const files = Array.from(event.target.files); // Now always a FileList
    const newFiles = files.map((file) => ({
      id: Date.now() + Math.random(),
      name: file.name,
      icon: '/icon/page.svg', // logic for icon can go here
      file,
    }));

    setAttachments((prev) => [...prev, ...newFiles]);
  };

  //   Link with App Dropdown
  const [selectedApp, setSelectedApp] = useState({
    name: 'Jira',
    icon: '/icon/jira-icon.svg',
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const apps = [
    { name: 'Jira', icon: '/icon/jira-icon.svg' },
    { name: 'Trello', icon: '/icon/jira-icon.svg' },
    { name: 'Asana', icon: '/icon/jira-icon.svg' },
    { name: 'ClickUp', icon: '/icon/jira-icon.svg' },
  ];

  //   Status Dropdown
  const [selectedStatus, setSelectedStatus] = useState('Open');
  const [statusOpen, setStatusOpen] = useState(false);
  const statuses = ['Open', 'Closed', 'In Progress'];

  //   Milestone Dropdown
  const [selectedMilestone, setSelectedMilestone] = useState('Release 1.1');
  const [open, setOpen] = useState(false);

  const milestones = ['Release 1.0', 'Release 1.1', 'Release 2.0'];

  //   Reporter Dropdown
  const [selectedReporter, setSelectedReporter] = useState('Ravikant');
  const [openReporter, setOpenReporter] = useState(false);

  const reporters = ['Ravikant', 'John', 'Priya'];

  //   Assignee Dropdown
  const [selectedAssignees, setSelectedAssignees] = useState('Ranjan');
  const [openAssignees, setOpenAssignees] = useState(false);
  const assignees = ['Ranjan', 'Neha', 'Amit'];

  //   Severity Dropdown
  const [selectedSeverity, setSelectedSeverity] = useState('Blocker');
  const [openSeverity, setOpenSeverity] = useState(false);
  const severity = ['Blocker', 'Critical', 'Major', 'Minor'];

  return (
    <div className="basis-[28%]">
      <div className="bg-white rounded-lg shadow border border-gray-200 p-4 space-y-4 h-fit">
        {/* <div className="flex justify-between items-center">
          <span className="text-[#717680] font-medium text-sm">Status:</span>
          <div className="relative w-[40%]">
            <select className="border-1 w-full  border-[#F9DBAF] rounded-full px-2 py-0.5 text-[#B93815] bg-[#FEF6EE] text-sm font-medium appearance-none">
              <option className='text-[#B93815] text-sm font-medium'>Open</option>
              <option className='text-[#B93815] text-sm font-medium'>Closed</option>
              <option className='text-[#B93815] text-sm font-medium'>In Progress</option>
            </select>
            <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
              <svg
                className="w-3 h-3 text-[#EF6820]"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </span>
          </div>
        </div> */}
        <div className="flex justify-between items-center relative">
          <p className="text-[#717680] font-medium text-sm">Status:</p>

          <div className="relative">
            {/* Button */}
            <button
              type="button"
              onClick={() => setStatusOpen((prev) => !prev)}
              className="flex items-center justify-end w-full gap-1 border-1 border-[#F9DBAF] rounded-full px-2 py-0.5 text-[#B93815] bg-[#FEF6EE] text-sm font-medium"
            >
              {selectedStatus}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`w-3 h-3 transition-transform text-[#EF6820]`}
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

            {/* Dropdown Menu */}
            {statusOpen && (
              <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200  rounded-lg shadow-md z-10">
                {statuses.map((status) => (
                  <div
                    key={status}
                    onClick={() => {
                      setSelectedStatus(status);
                      setStatusOpen(false);
                    }}
                    className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-[#B93815] text-sm font-medium"
                  >
                    {status}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <hr className="tex-[#D9D9D9]" />
        <div className="text-sm font-medium space-y-4 text-[#181D27]">
          {/* ------------------------- Milestone ------------------------- */}
          <div className="flex justify-between items-center relative">
            <p className="text-[#717680] font-medium text-sm">Milestone:</p>

            <div className="relative">
              {/* Button */}
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="flex items-center justify-end w-32 gap-1 py-1 bg-white text-[#181D27] font-medium text-sm focus:outline-none hover:bg-gray-50"
              >
                {selectedMilestone}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-3 h-3 transition-transform text-[#A4A7AE] ${
                    open ? 'rotate-180' : ''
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

              {/* Dropdown Menu */}
              {open && (
                <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200  rounded-lg shadow-md z-10">
                  {milestones.map((milestone) => (
                    <div
                      key={milestone}
                      onClick={() => {
                        setSelectedMilestone(milestone);
                        setOpen(false);
                      }}
                      className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-[#181D27] font-medium text-sm"
                    >
                      {milestone}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Time spent */}
          <div className="flex justify-between items-center">
            <p className="text-[#717680] font-medium text-sm">Time spent:</p>{' '}
            <span className="text-[#181D27] font-medium text-sm">
              14s 500ms
            </span>
          </div>

          {/* Reported by */}
          <div className="flex justify-between items-center relative">
            <p className="text-[#717680] font-medium text-sm">Reported by:</p>

            <div className="relative">
              {/* Button */}
              <button
                type="button"
                onClick={() => setOpenReporter((prev) => !prev)}
                className="flex items-center justify-end gap-1 w-32 rounded py-1 bg-white focus:outline-none hover:bg-gray-50 text-[#181D27] font-medium text-sm"
              >
                {selectedReporter}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-3 h-3 transition-transform text-[#A4A7AE]] ${
                    openReporter ? 'rotate-180' : ''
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

              {/* Dropdown Menu */}
              {openReporter && (
                <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-md z-10">
                  {reporters.map((reporter) => (
                    <div
                      key={reporter}
                      onClick={() => {
                        setSelectedReporter(reporter);
                        setOpenReporter(false);
                      }}
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-[#181D27] font-medium text-sm"
                    >
                      {reporter}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assignee */}
          <div className="flex justify-between items-center relative">
            <p className="text-[#717680] font-medium text-sm">Assignee:</p>

            <div className="relative">
              {/* Button */}
              <button
                type="button"
                onClick={() => setOpenAssignees((prev) => !prev)}
                className="flex items-center justify-end gap-1 w-32 rounded py-1 bg-white focus:outline-none hover:bg-gray-50 text-[#181D27] font-medium text-sm"
              >
                {selectedAssignees}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-3 h-3 transition-transform text-[#A4A7AE]] ${
                    openAssignees ? 'rotate-180' : ''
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

              {/* Dropdown Menu */}
              {openAssignees && (
                <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-md z-10">
                  {assignees.map((assignee) => (
                    <div
                      key={assignee}
                      onClick={() => {
                        setSelectedAssignees(assignee);
                        setOpenAssignees(false);
                      }}
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-[#181D27] font-medium text-sm"
                    >
                      {assignee}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Severity */}
          <div className="flex justify-between items-center relative">
            <p className="text-[#717680] font-medium text-sm">Severity:</p>

            <div className="relative">
              {/* Button */}
              <button
                type="button"
                onClick={() => setOpenSeverity((prev) => !prev)}
                className="flex items-center justify-end gap-1 w-32 rounded py-1 bg-white focus:outline-none hover:bg-gray-50 text-[#181D27] font-medium text-sm"
              >
                {selectedSeverity}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-3 h-3 transition-transform text-[#A4A7AE]] ${
                    openSeverity ? 'rotate-180' : ''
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

              {/* Dropdown Menu */}
              {openSeverity && (
                <div className="absolute right-0 mt-1 w-32 bg-white border border-gray-200 rounded-lg shadow-md z-10">
                  {severity.map((severity) => (
                    <div
                      key={severity}
                      onClick={() => {
                        setSelectedSeverity(severity);
                        setOpenSeverity(false);
                      }}
                      className="px-3 py-2 text-[#181D27] font-medium text-sm hover:bg-gray-100 cursor-pointer"
                    >
                      {severity}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Created on */}
          <div className="flex justify-between items-center">
            <p className="text-[#717680] font-medium text-sm">Created on:</p>{' '}
            <span>2023-10-01</span>
          </div>

          {/* Test Case */}
          <div className="flex justify-between items-center">
            <p className="text-[#717680] font-medium text-sm">Test Case ID:</p>
            <span> TC-0001</span>
          </div>

          {/* Link with App - Custom Dropdown */}
          <div className="flex justify-between items-center relative">
            <p className="text-[#717680] font-medium text-sm flex items-center gap-1">
              Link with App:
            </p>

            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded px-3 py-1 bg-white text-sm"
              >
                <Image
                  src={selectedApp.icon}
                  alt={selectedApp.icon}
                  width={16}
                  height={16}
                />
                {selectedApp.name}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`w-3 h-3 transition-transform text-[#A4A7AE]] ${
                    dropdownOpen ? 'rotate-180' : ''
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

              {dropdownOpen && (
                <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded shadow-md z-10">
                  {apps.map((app) => (
                    <div
                      key={app.name}
                      onClick={() => {
                        setSelectedApp(app);
                        setDropdownOpen(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 cursor-pointer"
                    >
                      <Image
                        src={app.icon}
                        alt={app.icon}
                        width={16}
                        height={16}
                      />
                      <span>{app.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Attachments */}
      <div className="bg-white rounded-lg shadow border border-gray-200 p-4 space-y-4 h-fit mt-4">
        <div className="text-xs font-medium text-[#717680] mb-2">
          Attach Files
        </div>

        {/* Upload clickable area */}
        <div
          onClick={handleUploadClick}
          className="flex gap-3 border border-gray-300 rounded-lg p-4 text-center text-sm text-gray-500 cursor-pointer hover:bg-gray-50"
        >
          <div className="border-[#e9eaeb] flex items-center justify-center p-2 rounded-md border">
            <Image
              src="/icon/upload-icon.svg"
              alt="upload-icon"
              width={16}
              height={16}
            />
          </div>
          <div className="flex flex-col text-left">
            <div>
              <span className="text-[#6941C6] font-semibold text-sm">
                Click to upload
              </span>{' '}
              <span className="font-normal text-sm text-[#535862]">
                or drag and drop
              </span>
            </div>
            <div className="text-xs text-[#535862] font-normal">
              CSV, Doc, PDF or XLS (max. 5mb)
            </div>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          multiple
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
        />
        {/* File list */}
        {attachments.map((file) => (
          <div
            key={file.id}
            className="flex items-center justify-between mt-3 border border-gray-200 rounded-md px-3 py-2"
          >
            <div className="flex gap-2">
              <Image src={file.icon} alt={file.icon} width={16} height={16} />
              <span className="text-[#414651] font-medium text-sm">
                {file.name}
              </span>
            </div>
            <button
              onClick={() => handleDelete(file.id)}
              className="hover:opacity-70"
            >
              <Image
                src="/icon/delete.svg"
                alt="delete"
                width={16}
                height={16}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RightPanel;
