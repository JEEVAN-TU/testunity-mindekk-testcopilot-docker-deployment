'use client';

import { useRouter } from 'next/navigation'; // ✅ Import router hook
import { useState } from 'react';
import CommentSection from './commentSection';
import RightPanel from './rightPannel';

const EditIssuePage = ({ id }) => {
  const router = useRouter(); // ✅ Define router here

  const description = `When a project has more than 10 members (exceeding the default "Rows per page" setting), navigating to the second page of the "Members" list displays "No members found in this project". Additionally, after attempting to navigate to the second page, the "Previous" page button becomes incorrectly greyed out/disabled, even though the user is on "Page 1 of 2" and there should be a previous page to return to. This makes it impossible to view members beyond the first page.`;

  const [issueDetails, setIssueDetails] = useState(
    `${description}

Pre-conditions -

1. User is logged into TestCopilot with permissions to view project members.
2. The current project has more than 10 members.
3. The "Rows per page" setting is set to 10.
   • The pagination control still indicates "Page 1 of 2", which is incorrect as the content has changed.
   • The "(Previous left arrow)" pagination button is incorrectly greyed out/disabled, preventing navigation back to the first page of members.
   • The "(Next right arrow)" pagination button is also greyed out/disabled.`
  );

  const handleSave = () => {
    alert('Issue saved successfully!');
    console.log('Updated issue details:', issueDetails);
  };

  // const handleCancel = () => {
  //   setIsEditing(false);
  // };

  const handleCancel = () => {
    router.push(`/issues-list/${id}`);
  };

  return (
    <div className="flex flex-col p-6 bg-gray-50 min-h-screen">
      <div className="text-sm text-gray-500 mb-4 flex items-center gap-2">
        <span className="text-[#535862] font-semibold text-sm">Issues</span>
        <span>{'>'}</span>
        <span className="text-[#333333] text-sm font-semibold">
          Issue Details {id}
        </span>
      </div>

      <div className="flex w-full gap-[2%]">
        <div className="basis-[70%] flex flex-col">
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[#717680] font-medium text-sm block mb-1">
                  {id}
                </span>
                <h1 className="text-lg font-medium text-[#181D27]">
                  Issue-Title [ Error Login ]
                </h1>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCancel}
                  className="px-4 py-2 border-1 border-[#D5D7DA] text-[#414651] rounded-lg text-sm font-semibold shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs),0px_-2px_0px_0px_var(--ColorsEffectsShadowsshadow-skeumorphic-inner)_inset,0px_0px_0px_1px_var(--ColorsEffectsShadowsshadow-skeumorphic-inner-border)_inset]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 text-white  bg-[#7f56d9] rounded-lg text-sm font-medium"
                >
                  Save
                </button>
              </div>
            </div>

            <h2 className="font-medium text-xs text-[#717680] mb-1">
              Issue Details
            </h2>
            <div className="w-full rounded-sm font-semibold  p-2 text-sm text-[#181D27]  border-1 border-[#E9EAEB] ">
              <span className="px-2 font-semibold text-sm text-[#181D27]">
                Description -{' '}
              </span>
              <textarea
                value={issueDetails}
                onChange={(e) => setIssueDetails(e.target.value)}
                className="w-full p-2 resize-y min-h-[320px] outline-0"
              />
              <p>
                <span>Description - </span>
                <div>{description}</div>
              </p>
            </div>
          </div>

          <CommentSection />
        </div>

        <RightPanel />
      </div>
    </div>
  );
};

export default EditIssuePage;
