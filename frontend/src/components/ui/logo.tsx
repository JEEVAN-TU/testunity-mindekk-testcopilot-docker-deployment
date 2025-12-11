import Image from 'next/image';

export default function Logo() {
  return (
    <div className="absolute top-0 left-0 flex items-center p-4">
      <Image
        src="/images/copilot-icon.svg"
        alt="Logo"
        width={110}
        height={110}
      />
    </div>
  );
}
