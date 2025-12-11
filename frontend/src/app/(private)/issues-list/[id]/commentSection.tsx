import Image from 'next/image';
import { useState } from 'react';

const CommentSection = () => {
  const [comments, setComments] = useState([
    {
      id: 1,
      user: 'John',
      avatar: 'https://i.pravatar.cc/32',
      text: 'As a user, I want to log in using my email address so that I can access my account securely.',
      time: '11:00 PM',
    },
    {
      id: 2,
      user: 'John',
      avatar: 'https://i.pravatar.cc/32',
      text: 'As a user, I want to log in using my email address so that I can access my account securely.',
      time: '11:00 PM',
    },
  ]);
  const [newComment, setNewComment] = useState('');

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    setComments([
      ...comments,
      {
        id: comments.length + 1,
        user: 'John',
        avatar: 'https://i.pravatar.cc/32',
        text: newComment,
        time: '11:05 PM',
      },
    ]);
    setNewComment('');
  };

  return (
    <div className="bg-white rounded-lg shadow border border-gray-200 p-6 mt-4">
      <h2 className="font-medium text-xs text-[#717680] mb-4">Comments</h2>
      <div className="space-y-4 mb-4">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex items-start justify-between gap-2 bg-[#f5f5f5] p-4 rounded-md"
          >
            <div className="flex items-start gap-2">
              <Image
                src={c.avatar}
                alt={c.user}
                width={32}
                height={32}
                className="rounded-full"
              />
              <div>
                <p className="text-xs font-medium text-[#717680]">{c.user}</p>
                <p className="text-sm font-medium text-[#333333]">{c.text}</p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#717680]">{c.time}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="Write your comment here..."
          className="flex-1 border border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-1 focus:ring-gray-200 placeholder:text-[#999999] placeholder:text-sm placeholder:font-medium font-medium text-sm"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={handleAddComment}
          className="px-3 py-2.5 bg-[#7F56D9] rounded-md"
        >
          <Image
            src="/icon/send.svg"
            alt="Send"
            className="filter invert text-white"
            width={16}
            height={16}
          />
        </button>
      </div>
    </div>
  );
};

export default CommentSection;
