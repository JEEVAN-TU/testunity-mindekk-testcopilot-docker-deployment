'use client';
import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';

type ColorKey = 'green' | 'yellow' | 'gray' | 'red' | 'purple';
type Priority = { id: number; name: string; color: ColorKey };
const COLORS: Record<
  ColorKey,
  { name: string; dot: string; bgPill: string; border: string; text: string }
> = {
  green: {
    name: 'Green',
    dot: 'bg-green-500',
    bgPill: 'bg-green-100',
    border: 'border-green-400',
    text: 'text-green-700',
  },
  yellow: {
    name: 'Yellow',
    dot: 'bg-yellow-500',
    bgPill: 'bg-yellow-100',
    border: 'border-yellow-400',
    text: 'text-yellow-700',
  },
  gray: {
    name: 'Gray',
    dot: 'bg-gray-500',
    bgPill: 'bg-gray-100',
    border: 'border-gray-400',
    text: 'text-gray-700',
  },
  red: {
    name: 'Red',
    dot: 'bg-red-500',
    bgPill: 'bg-red-100',
    border: 'border-red-400',
    text: 'text-red-700',
  },
  purple: {
    name: 'Purple',
    dot: 'bg-purple-600',
    bgPill: 'bg-purple-100',
    border: 'border-purple-400',
    text: 'text-purple-700',
  },
};

let NEXT_ID = 1000;

export default function TestCasePriority() {
  const [items, setItems] = useState<Priority[]>([
    { id: 1, name: 'Low', color: 'green' },
    { id: 2, name: 'Medium', color: 'yellow' },
  ]);

  // modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<Priority | null>(null);
  const [deleting, setDeleting] = useState<Priority | null>(null);

  // form state
  const [title, setTitle] = useState('');
  const [color, setColor] = useState<ColorKey>('gray');

  const openAdd = () => {
    setTitle('');
    setColor('gray');
    setIsAddOpen(true);
    setIsEditOpen(false);
  };

  const openEdit = (p: Priority) => {
    setEditing(p);
    setTitle(p.name);
    setColor(p.color);
    setIsEditOpen(true);
    setIsAddOpen(false);
  };

  const openDelete = (p: Priority) => {
    setDeleting(p);
    setIsDeleteOpen(true);
  };

  const closeModals = () => {
    setIsAddOpen(false);
    setIsEditOpen(false);
    setIsDeleteOpen(false);
    setEditing(null);
    setDeleting(null);
    setTitle('');
  };

  const handleAdd = () => {
    const name = title.trim();
    if (!name) return;
    const newItem: Priority = { id: ++NEXT_ID, name, color };
    setItems((s) => [...s, newItem]);
    closeModals();
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    const name = title.trim();
    if (!name) return;
    setItems((s) =>
      s.map((it) => (it.id === editing.id ? { ...it, name, color } : it))
    );
    closeModals();
  };

  const handleDelete = () => {
    if (!deleting) return;
    setItems((s) => s.filter((it) => it.id !== deleting.id));
    closeModals();
  };

  // Color picker
  const ColorPicker: React.FC<{
    value: ColorKey;
    onChange: (c: ColorKey) => void;
  }> = ({ value, onChange }) => {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      const onDoc = (e: MouseEvent) => {
        if (!wrapperRef.current) return;
        if (!wrapperRef.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener('mousedown', onDoc);
      return () => document.removeEventListener('mousedown', onDoc);
    }, []);

    return (
      <div className="relative inline-block" ref={wrapperRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${COLORS[value].border} ${COLORS[value].bgPill} text-sm`}
        >
          <span className={`w-3 h-3 rounded-full ${COLORS[value].dot}`} />
          <span className={` font-medium`}>{COLORS[value].name}</span>
          <Image
            src="/icon/chevron-selector-vertical.svg"
            alt="dropdown-icon"
            width={12}
            height={12}
          />
        </button>

        {open && (
          <div className="absolute left-0 mt-2 w-44 bg-white border border-gray-200 rounded shadow z-50">
            {(['green', 'yellow', 'gray', 'red', 'purple'] as ColorKey[]).map(
              (c) => (
                <div
                  key={c}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                  className="px-3 py-2 flex items-center gap-3 cursor-pointer hover:bg-gray-50"
                >
                  <span className={`w-3 h-3 rounded-full ${COLORS[c].dot}`} />
                  <span className={`${COLORS[c].text} text-sm`}>
                    {COLORS[c].name}
                  </span>
                </div>
              )
            )}
          </div>
        )}
      </div>
    );
  };

  // Modal wrapper
  const ModalWrapper: React.FC<{
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    primaryLabel?: string;
    onPrimary?: () => void;
    danger?: boolean;
  }> = ({
    title,
    onClose,
    children,
    primaryLabel = 'Save',
    onPrimary,
    danger,
  }) => {
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div
          className="absolute inset-0 bg-black opacity-70"
          onClick={onClose}
        />
        <div
          className="relative bg-white rounded-lg shadow-2xl w-[500px] p-6 z-10 
             bg-[url('/icon/Background-pattern-decorative.svg')] 
             bg-no-repeat bg-left-top bg-[length:300px_300px]"
        >
          <button
            onClick={onClose}
            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
            >
              <path
                d="M6 6l8 8M14 6l-8 8"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <h3 className="text-lg text-left font-semibold text-[#181D27] mb-4">
            {title}
          </h3>
          <div className="text-left">{children}</div>
          <div className="mt-6 flex gap-3 justify-start">
            <button
              onClick={onClose}
              className="px-5 py-2 w-full rounded-md border border-gray-300 bg-white text-gray-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={onPrimary}
              className={`px-6 py-2 w-full rounded-md text-white cursor-pointer ${
                danger ? 'bg-[#D92D20]' : 'bg-[#7F56D9]'
              }`}
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Input with focus only once
  const FocusedInput: React.FC<{
    value: string;
    onChange: (v: string) => void;
    onEnter: () => void;
    onEscape: () => void;
  }> = ({ value, onChange, onEnter, onEscape }) => {
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
      inputRef.current?.focus();
    }, []); // only once when mounted

    return (
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onEnter();
          if (e.key === 'Escape') onEscape();
        }}
        placeholder="Enter Priority Title"
        className="w-full border border-gray-200 rounded-md px-3 py-2 text-base focus:outline-none focus:ring-1 focus:ring-gray-300 bg-white placeholder:text-[#717680] placeholder:font-normal shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs)]"
      />
    );
  };

  return (
    <div className="w-full mb-6">
      <div className="bg-white flex flex-col gap-6 rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col gap-2 text-left text-[#181D27]">
          <h2 className="text-2xl font-medium  mb-1 text-left">
            Test Case Priority
          </h2>
          <p className="text-base font-normal  text-left">
            Add test cases priorities in this list.
          </p>
        </div>
        <div className="space-y-3">
          {items.map((p) => (
            <div key={p.id} className="flex items-center gap-5">
              <div className="flex items-center gap-3">
                <div
                  className={`w-7 h-7 rounded-full border ${COLORS[p.color].border} flex items-center justify-center`}
                >
                  <span
                    className={`w-full h-full rounded-full ${COLORS[p.color].bgPill} flex justify-center items-center`}
                  >
                    <Image
                      src="/icon/chevron-selector-vertical.svg"
                      alt="drop-down-icon"
                      width={12}
                      height={12}
                    />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#414651]">
                    {p.name}
                  </span>
                  <button
                    onClick={() => openEdit(p)}
                    title="Edit"
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <Image
                      src="/icon/update-icon.svg"
                      alt="update-icon"
                      width={12}
                      height={12}
                    />
                  </button>
                </div>
              </div>
              <div>
                <button
                  onClick={() => openDelete(p)}
                  className="cursor-pointer"
                >
                  <Image
                    src="/icon/delete.svg"
                    alt="delete-icon"
                    width={16}
                    height={16}
                  />
                </button>
              </div>
            </div>
          ))}

          <div>
            <button
              onClick={openAdd}
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <div
                className={`w-7 h-7 rounded-full border ${COLORS.gray.border} flex items-center justify-center`}
              >
                <span
                  className={`w-full h-full rounded-full ${COLORS.gray.bgPill} flex justify-center items-center`}
                >
                  <Image
                    src="/icon/chevron-selector-vertical.svg"
                    alt="drop-down-icon"
                    width={12}
                    height={12}
                  />
                </span>
              </div>
              <div>
                <span className="font-medium">Add Priority</span>
                <span className="text-lg">＋</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {isAddOpen && (
        <ModalWrapper
          title="Add Priority"
          onClose={closeModals}
          primaryLabel="Add"
          onPrimary={handleAdd}
        >
          <div className="mb-4 text-[#414651] font-normal text-sm">
            <ColorPicker value={color} onChange={(c) => setColor(c)} />
          </div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <span className="text-[#414651] font-medium text-sm">
              Priority Title
            </span>{' '}
            <span className="text-[#7F56D9]">*</span>
          </label>
          <FocusedInput
            value={title}
            onChange={setTitle}
            onEnter={handleAdd}
            onEscape={closeModals}
          />
        </ModalWrapper>
      )}

      {/* Edit Modal */}
      {isEditOpen && editing && (
        <ModalWrapper
          title="Edit Priority"
          onClose={closeModals}
          primaryLabel="Save"
          onPrimary={handleSaveEdit}
        >
          <div className="mb-4">
            <ColorPicker value={color} onChange={(c) => setColor(c)} />
          </div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <span className="text-[#414651] font-medium text-sm">
              Priority Title
            </span>{' '}
            <span className="text-[#7F56D9]">*</span>
          </label>
          <FocusedInput
            value={title}
            onChange={setTitle}
            onEnter={handleSaveEdit}
            onEscape={closeModals}
          />
        </ModalWrapper>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteOpen && deleting && (
        <ModalWrapper
          title="Delete Priority"
          onClose={closeModals}
          primaryLabel="Delete"
          onPrimary={handleDelete}
          danger
        >
          <p className="text-gray-700 text-md font-normal">
            Are you sure you want to delete <span>{deleting.name}</span>{' '}
            priority? This action cannot be undone.
          </p>
        </ModalWrapper>
      )}
    </div>
  );
}
