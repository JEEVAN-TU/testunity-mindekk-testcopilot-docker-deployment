'use client';
import { X } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

interface IntegrationCardProps {
  title: string;
  description: string;
  badge?: string;
  badgeIcon?: string; // Optional badge icon
  preIntegrated?: boolean;
  imageSrc?: string; // Optional image source
}

export default function IntegrationCard({
  title,
  description,
  badge,
  badgeIcon, // Optional badge icon
  preIntegrated,
  imageSrc, // Optional image source
}: IntegrationCardProps) {
  const [showModal, setShowModal] = useState(false);
  const [connected, setConnected] = useState(false); // track connection status

  const handlePopupAction = () => {
    setConnected(!connected); // toggle state
    setShowModal(false); // close popup
  };

  // Modal inside dropdown
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const apps = [
    {
      name: 'Jira On Cloud',
    },
    {
      name: 'Jira Server',
    },
  ];

  const [selectedApp, setSelectedApp] = useState(apps[0]);

  return (
    <>
      {/* Card */}
      <div className="w-full rounded-xl border border-gray-200 p-4 flex gap-4 shadow-sm bg-white">
        {/* Random placeholder icon */}
        <div className="w-12 h-10 p-2 rounded-md border mb-2 shadow-sm bg-white flex items-center justify-center">
          {imageSrc ? (
            <Image 
              src={imageSrc} 
              alt={title} 
              width={40} 
              height={40} 
              className="w-full h-full object-contain" 
            />
          ) : (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center text-xs text-gray-400">
              Icon
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <>
            <h3 className="font-medium text-[#181D27] text-[18px]">{title}</h3>
            <p className="text-xs text-[#535862] font-normal mt-1">
              {description}
            </p>
            {badge && (
              <div className="mt-1 text-sm font-bold text-black flex gap-1">
                {badgeIcon && (
                  <Image 
                    src={badgeIcon} 
                    alt="" 
                    width={14} 
                    height={14} 
                    className="h-3.5 w-3.5"
                  />
                )}
                <span>{badge}</span>
              </div>
            )}
          </>
          {/* button */}
          <>
            {preIntegrated ? (
              <button
                disabled
                className="w-[150px] cursor-not-allowed rounded-md border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-400"
              >
                ✓ Pre-integrated
              </button>
            ) : (
              <button
                onClick={() => setShowModal(true)}
                className={`w-30 rounded-md px-4 py-2 text-sm font-medium ${
                  connected
                    ? 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    : 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
                }`}
              >
                {connected ? (
                  <span className="flex items-center justify-center gap-1 p-0 m-0">
                    <Image
                      src="/icon/closeX-icon.svg"
                      alt="close"
                      width={16}
                      height={16}
                    />

                    <span className="text-[14px] text-[#414651]">
                      Disconnect
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-1">
                    <Image
                      src="/icon/plus-icon.svg"
                      alt="close"
                      width={12}
                      height={12}
                    />
                    <span className="text-[14px]">Connect</span>
                  </span>
                )}
              </button>
            )}
          </>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div
            className="bg-white rounded-2xl p-6 w-[500px] relative shadow-lg bg-[url('/icon/Background-pattern-decorative.svg')] 
             bg-no-repeat bg-left-top bg-[length:200px_200px]"
          >
            <div className="text-lg font-semibold flex items-center justify-between mb-6">
              <h2>Integrate</h2>

              {/* Close button*/}
              <button
                onClick={() => setShowModal(false)}
                className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal content */}
            <div className="flex flex-col items-center gap-4">
              {/* Icons placeholder */}
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md border shadow-sm bg-white flex items-center justify-center">
                  {imageSrc ? (
                    <Image 
                      src={imageSrc} 
                      alt={title} 
                      width={20} 
                      height={20} 
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[10px] text-gray-400">
                      {title[0]}
                    </div>
                  )}
                </div>
                <span>
                  <Image
                    src="/icon/bidirectional-icon.svg"
                    alt="bidirectional-icon"
                    width={18}
                    height={16}
                  />{' '}
                </span>
                <div className="w-8 h-8 rounded-md border shadow-sm bg-white flex items-center justify-center">
                  <Image
                    src="/icon/test-buddy-icon.svg"
                    alt="test-buddy-icon"
                    width={20}
                    height={20}
                    className="w-full h-full"
                  />{' '}
                </div>
              </div>

              <h2 className="text-lg font-semibold text-gray-900">
                {connected
                  ? `Disconnect from ${title}`
                  : `Integrate with your ${title} Account`}
              </h2>
              <p className="text-sm text-gray-500 text-center">
                {connected
                  ? `You are currently connected to ${title}. Do you want to disconnect?`
                  : `Create issues in ${title} directly from TestBuddy co-pilot`}
              </p>

              {/* Select only if connecting */}
              {!connected && (
                <div className="w-full">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Instance Type <span className="text-red-500">*</span>
                  </label>
                  <div className="relative w-full">
                    {/* Dropdown button */}
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700
                   shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <div className="flex items-center gap-2">
                        <span>{selectedApp.name}</span>
                      </div>
                      <svg
                        className={`h-4 w-4 text-gray-500 transition-transform ${
                          dropdownOpen ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {/* Dropdown menu */}
                    {dropdownOpen && (
                      <div className="absolute left-0 mt-2 w-full rounded-lg border border-gray-200 bg-white shadow-lg z-10">
                        {apps.map((app) => (
                          <div
                            key={app.name}
                            onClick={() => {
                              setSelectedApp(app);
                              setDropdownOpen(false);
                            }}
                            className={`flex items-center gap-2 px-4 py-2 text-sm cursor-pointer
                ${
                  selectedApp.name === app.name
                    ? 'bg-gray-100 '
                    : 'hover:bg-gray-50 text-gray-700'
                }`}
                          >
                            <span>{app.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="flex w-full justify-end gap-3 mt-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="rounded-md w-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePopupAction}
                  className={`rounded-md w-full px-4 py-2 text-sm font-medium text-white ${
                    connected
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-[#6D28D9] hover:bg-[#5B21B6]'
                  }`}
                >
                  {connected ? 'Disconnect' : 'Connect'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
