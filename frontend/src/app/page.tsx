'use client';

import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
// import Spinner from '@/components/ui/spinner'

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get('token');
    router.replace(token ? '/dashboard' : '/signup');
  }, [router]);

  return (
    <div className="fixed inset-0 flex items-center justify-center">
      {/* <Spinner /> */}
    </div>
  );
}
