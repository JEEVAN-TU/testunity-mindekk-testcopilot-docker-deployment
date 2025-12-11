import Image from 'next/image';
import React from 'react';
import { createPortal } from 'react-dom';

interface DeleteModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteModal: React.FC<DeleteModalProps> = ({ onClose, onConfirm }) => {
  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center">
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-black opacity-50"></div>

      {/* Modal Content */}
      <div className="relative bg-white rounded-lg shadow-lg w-[380px] p-6 z-10">
        {/* Close Button */}
        <div className="flex justify-between">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 text-lg"
          >
            ✕
          </button>

          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="bg-red-100 p-3 rounded-full">
              <Image
                src="/icon/red-delete.svg"
                alt="Delete Icon"
                width={16}
                height={16}
              />
            </div>
          </div>
        </div>

        {/* Title */}
        <h2 className="text-lg font-normal text-[#181D27] text-left">
          <span className="font-semibold">Delete</span>{' '}
          <span>Defects/Issues</span>
        </h2>

        {/* Subtitle */}
        <p className="text-[#535862] font-normal text-[14px] text-left mt-1 mb-5 text-sm">
          Are you sure you want to delete this Defect? This action cannot be
          undone.
        </p>

        {/* Buttons */}
        <div className="flex justify-start gap-3">
          <button
            onClick={onClose}
            className="w-full px-5 py-2 rounded-lg border-1 border-[#D5D7DA] font-semibold text-[16px] bg-white text-[#414651] cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="w-full px-5 py-2 rounded-lg font-semibold text-[16px] bg-[#D92D20] text-white cursor-pointer"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DeleteModal;
