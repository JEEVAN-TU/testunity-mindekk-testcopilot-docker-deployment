import Image from 'next/image';
import { useRouter } from 'next/navigation'; // ✅ Import router hook
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Position {
  top: number;
  left: number;
}
interface TableMenuProps {
  onDelete: () => void;
  issue: {
    id: string;
    // Add other fields if needed
  };
}

const TableMenu: React.FC<TableMenuProps> = ({ onDelete, issue }) => {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter(); // ✅ Define router here

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleClick = () => {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPosition({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX - 120,
      });
    }
    setOpen(!open);
  };

  const handleView = () => {
    console.log('View Defect Clicked ✅');
  };

  // const handleEdit = () => {
  //   console.log('Edit Defect Clicked ✅');
  // };

  const handleDelete = () => {
    console.log('Delete Defect Clicked ✅');
    setOpen(false);
    onDelete();
  };

  // Menu component
  const menu = (
    <div
      ref={menuRef}
      className="absolute z-[9999] w-40 bg-white shadow-lg border border-gray-200 rounded-md py-2"
      style={{
        top: position.top,
        left: position.left,
        position: 'absolute',
      }}
    >
      <button
        className="flex items-center w-full px-4 py-2 font-semibold text-md  text-[#414651] hover:bg-gray-100"
        onClick={handleView}
      >
        <Image
          src="/icon/view.svg"
          alt="View"
          className="mr-2"
          width={16}
          height={16}
        />
        View Defect
      </button>
      <button
        className="flex items-center w-full px-4 py-2 font-semibold text-md  text-[#414651] hover:bg-gray-100"
        // onClick={handleEdit}
        onClick={() => router.push(`/issues-list/${issue.id}?edit=true`)}
      >
        <Image
          src="/icon/edit.svg"
          alt="Edit"
          className="mr-2"
          width={16}
          height={16}
        />
        Edit Defect
      </button>
      <button
        className="flex items-center w-full px-4 py-2 font-semibold text-md  text-[#414651] hover:bg-red-50"
        onClick={handleDelete}
      >
        <Image
          src="/icon/delete.svg"
          alt="Delete"
          className="mr-2"
          width={16}
          height={16}
        />
        Delete
      </button>
    </div>
  );

  return (
    <td className="px-3 py-2 relative">
      <button
        ref={buttonRef}
        className="text-gray-500 hover:text-gray-700"
        onClick={handleClick}
      >
        ...
      </button>

      {/* Render menu using portal to escape table overflow */}
      {open && createPortal(menu, document.body)}
    </td>
  );
};

export default TableMenu;
