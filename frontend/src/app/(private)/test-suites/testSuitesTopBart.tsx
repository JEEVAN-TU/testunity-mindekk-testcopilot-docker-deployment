export default function TestSuitesTopBar() {
  return (
    <div className="relative flex flex-col bg-white w-full">
      <div className="flex flex-wrap items-center justify-between p-2">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">Test Suites</span>
        </div>
        <div className="w-full md:absolute md:left-1/2 md:mt-0 md:w-auto md:-translate-x-1/2"></div>
      </div>
      <div className="h-px w-full bg-gray-200"></div>
    </div>
  );
}
