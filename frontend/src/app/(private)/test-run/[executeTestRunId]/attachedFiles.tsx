import { ImageIcon, FileTextIcon } from 'lucide-react';

const AttachedFiles = () => {
  const files = [
    { name: 'Login_Screenshot', type: 'image' },
    { name: 'Final_Requirement.Doc', type: 'doc' },
  ];

  return (
    <div className="bg-gray-50 p-4 rounded-md mt-4">
      <p className="text-sm text-[#6B7280] font-medium mb-3">Attached Files</p>
      <ul className="space-y-2">
        {files.map((file, index) => (
          <li
            key={index}
            className="flex items-center space-x-2 text-sm text-[#111827] hover:underline cursor-pointer"
          >
            <span className="text-[#6B7280]">
              {file.type === 'image' ? (
                <ImageIcon className="w-4 h-4" />
              ) : (
                <FileTextIcon className="w-4 h-4" />
              )}
            </span>
            <span>{file.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AttachedFiles;
