import { useRouter } from 'next/navigation';
import CommentSection from './commentSection';
import RightPanel from './rightPannel';

const IssueDetails = ({ id }) => {
  const router = useRouter();
  return (
    <div className="flex flex-col p-6 bg-gray-50 min-h-screen">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500 mb-4 flex items-center gap-2">
        <span className="text-[#535862] font-semibold text-sm">Issues</span>
        <span>{'>'}</span>
        <span className="text-[#333333] text-sm font-semibold">
          Issue Details {id}
        </span>
      </div>

      <div className="flex w-full gap-[2%]">
        <div className="basis-[70%] flex flex-col">
          {/* Left Content and Top section */}
          <div className=" bg-white rounded-lg shadow border border-gray-200 p-6">
            {/* Title and Edit */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[#717680] font-medium text-sm block mb-1">
                  {id}
                </span>
                <h1 className="text-lg font-medium text-[#181D27]">
                  Issue-Title [ Error Login ]
                </h1>
              </div>
              <button
                className="px-4 py-2 text-white bg-[#7f56d9] rounded-md font-medium cursor-pointer"
                onClick={() => router.push(`/issues-list/${id}?edit=true`)}
              >
                Edit
              </button>
            </div>

            {/* Issue Details */}
            <div className="mb-6">
              <h2 className="font-medium text-xs text-[#717680]">
                Issue Details
              </h2>
              <h3 className="font-semibold text-sm text-[#181D27]">
                Description -
              </h3>
              <p className="font-medium text-sm text-[#181D27] mb-4">
                {`When a project has more than 10 members (exceeding the default
                "Rows per page" setting), navigating to the second page of the
                "Members" list displays "No members found in this project".
                Additionally, after attempting to navigate to the second page,
                the "Previous" page button becomes incorrectly greyed
                out/disabled, even though the user is on "Page 1 of 2" and there
                should be a previous page to return to. This makes it impossible
                to view members beyond the first page.`}
              </p>

              <h3 className="font-semibold text-sm text-[#181D27] mb-2">
                Pre-conditions -
              </h3>
              <ul className="list-decimal ml-6 font-semibold text-sm text-[#181D27] mb-6">
                <li>
                  {`User is logged into TestCopilot with permissions to view
                  project members.`}
                </li>
                <li>The current project has more than 10 members</li>
                <li>
                  {`The "Rows per page" setting is set to 10.`}
                  <ul className="list-disc ml-6 mt-2">
                    <li>
                      {`The pagination control still indicates "Page 1 of 2",
                      which is incorrect as the content has changed.`}
                    </li>
                    <li>
                      {`The "(Previous left arrow)" pagination button is
                      incorrectly greyed out/disabled, preventing navigation
                      back to the first page of members.`}
                    </li>
                    <li>
                      {`The "(Next right arrow)" pagination button is also greyed
                      out/disabled.`}
                    </li>
                  </ul>
                </li>
              </ul>

              <h3 className="font-medium text-sm text-[#181D27] mb-2">
                Description -
              </h3>
              <p className="font-medium text-sm text-[#181D27] mb-6">
                {`When a project has more than 10 members (exceeding the default
                "Rows per page" setting), navigating to the second page of the
                "Members" list displays "No members found in this project".
                Additionally, after attempting to navigate to the second page,
                the "Previous" page button becomes incorrectly greyed
                out/disabled, even though the user is on "Page 1 of 2" and there
                should be a previous page to return to. This makes it impossible
                to view members beyond the first page.`}
              </p>
            </div>

            {/* Video Player */}
            <div className="mb-6">
              <video
                controls
                className="w-full rounded-lg border border-gray-200"
              >
                <source src="/sample-video.mp4" type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
          {/* Comments */}
          <CommentSection />
        </div>

        {/* Right Panel */}
        <RightPanel />
      </div>
    </div>
  );
};

export default IssueDetails;
