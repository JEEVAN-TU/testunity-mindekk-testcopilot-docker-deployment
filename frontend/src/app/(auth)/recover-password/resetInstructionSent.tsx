import Image from 'next/image';
import Link from 'next/link';

export default function ResetInstructionSent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center">
          {/* <CheckCircle className="h-10 w-10 text-transparent bg-gradient-to-r from-purple-500 to-orange-400 bg-clip-text" /> */}
          <Image src="/icon/circle.svg" alt="" width={80} height={80} />
        </div>

        <h2 className="text-2xl font-bold text-gray-900">
          Reset Instruction Sent
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Your Password Reset instruction are sent to your email address.
        </p>

        <p className="mt-6 text-sm text-gray-600">
          Go back to{' '}
          <Link
            href="/login"
            className="font-medium hover:underline"
            style={{ color: '#6841C6' }}
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
