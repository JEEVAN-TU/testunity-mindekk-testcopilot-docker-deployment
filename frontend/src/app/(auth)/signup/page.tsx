'use client';

import Spinner from '@/components/ui/spinner';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SignupForm } from './ SignupForm';

export default function Signup() {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      router.replace('/signup');
      setLoading(false);
    } else {
      setLoading(false);
      router.replace('/dashboard');
    }
  }, [router]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <SignupForm />;
}
