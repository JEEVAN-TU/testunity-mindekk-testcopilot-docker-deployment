'use client';

import dynamic from 'next/dynamic';

const InviteAcceptPage = dynamic(() => import('./InviteAcceptPage'));

export default function Page() {
  return <InviteAcceptPage />;
}
