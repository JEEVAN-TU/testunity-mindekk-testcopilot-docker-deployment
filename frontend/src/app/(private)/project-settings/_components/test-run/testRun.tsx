import { useState } from 'react';

export default function TestRunSettings() {
  const [autoComplete, setAutoComplete] = useState(true);
  const [allowClosed, setAllowClosed] = useState(false);

  return (
    <div className="w-full p-6 rounded-lg bg-white shadow border border-gray-200">
      {/* Heading */}
      <div className="text-[#181D27] text-left flex flex-col gap-2">
        <h2 className="text-2xl font-medium">Test Run</h2>
        <p className="text-base font-normal">Setup Test Run Basic Settings</p>
      </div>

      {/* Auto Complete Option */}
      <div className="flex items-start my-6">
        <button
          onClick={() => setAutoComplete(!autoComplete)}
          className={`relative w-9 h-5 flex-shrink-0 rounded-full transition-colors duration-200 mt-1 ${
            autoComplete ? 'bg-[#7F56D9]' : 'bg-gray-200'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transform transition-transform duration-200 ${
              autoComplete ? 'translate-x-4' : ''
            }`}
          ></span>
        </button>
        <div className="ml-3 p-0 text-left">
          <p className="text-base font-medium text-[#181D27]">Auto complete:</p>
          <p className="text-base font-normal text-[#717680] w-[68%]">
            Turn this option on if you want test runs to autocomplete if all
            tests cases have a result.
          </p>
        </div>
      </div>

      {/* Allow Closed Option */}
      <div className="flex items-start">
        <button
          onClick={() => setAllowClosed(!allowClosed)}
          className={`relative w-9 h-5 flex-shrink-0 rounded-full transition-colors duration-200 mt-1 ${
            allowClosed ? 'bg-[#7F56D9]' : 'bg-gray-200'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transform transition-transform duration-200 ${
              allowClosed ? 'translate-x-4' : ''
            }`}
          ></span>
        </button>
        <div className="ml-3 text-left">
          <p className="text-base font-medium text-[#181D27]">
            Allow to add results for cases in closed runs
          </p>
          <p className="text-base font-normal text-[#717680] w-[68%]">
            Turn on this option if you want to add test run results even if test
            run is completed.
          </p>
        </div>
      </div>
    </div>
  );
}
