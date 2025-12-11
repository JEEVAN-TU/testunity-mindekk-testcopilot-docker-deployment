'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/ui/logo';
import { PasswordInput } from '@/components/ui/PasswordInput';
import Spinner from '@/components/ui/spinner';
import { openApiRequest } from '@/utils/api-resolver/api';
import { setCurrentProjectId, setAuthToken } from '@/utils/userUtils';
import Cookies from 'js-cookie';
import { Mail } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { CarouselBanners } from './carousel';

interface FormData {
  email: string;
  password: string;
}
export interface User {
  _id: string;
  name: string;
  email: string;
  password?: string; // This is included in the response but shouldn't be used in the frontend
  avatar?: string;
  figmaAccessTokens?: string[];
  createdAt: string;
  updatedAt: string;
  __v: number;
  isVerified?: boolean;
  integrations?: string[];
  primaryRole?: string;
  referralSource?: string;
  testingFocus?: string;
  isOnboarded?: boolean;
  isOnboardingTourCompleted: boolean;
  currentProjectId: string;
}

export default function LoginPage() {
  const [LoginLoading, setLoginLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();

  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Use useEffect for client-side only operations
  useEffect(() => {
    const token = Cookies.get('token');
    if (!token) {
      setLoading(false);
    } else {
      router.replace('/dashboard');
    }
  }, [router]);

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const onSubmit = async (data: FormData) => {
    try {
      setLoginLoading(true);
      const response = await openApiRequest<{
        message: string;
        user: User;
        accessToken: string;
      }>({
        method: 'post',
        url: '/api/v1/user/login',
        data: { ...data },
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data) {
        const { accessToken, user } = response.data;
        
        // Store the token using our centralized function
        setAuthToken(accessToken, true);
        
        // Store user data
        setCurrentProjectId(user.currentProjectId, 7);
        Cookies.set('user', JSON.stringify(user), {
          expires: 7,
          secure: true,
          sameSite: 'strict',
        });

        // Check if there's a redirect URL stored (e.g., from invite acceptance)
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
        if (redirectUrl) {
          sessionStorage.removeItem('redirectAfterLogin');
          window.location.href = redirectUrl;
          return;
        }

        if (!response.data.user.isOnboarded) {
          router.push('/onboarding');
        } else {
          router.replace('/dashboard');
        }
      } else if (response?.status == 401) {
        toast.error(response?.data?.message);
      } else if (response?.status === 400) {
        toast.error(response?.data.message);
      } else if (response?.status === 404) {
        toast.error(response?.data.message);
      } else {
        toast.error('Something went wrong');
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setGoogleLoading(true);
      const response = await openApiRequest<{ url: string }>({
        method: 'get',
        url: '/api/v1/user/googleLogin',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.data.url) {
        window.location.href = response?.data.url;
        setGoogleLoading(false);
      }
    } catch (error) {
      console.error('Google login failed', error);
    }
  };

  const handleGithubLogin = async () => {
    try {
      setGithubLoading(true);
      const response = await openApiRequest<{ url: string }>({
        method: 'get',
        url: '/api/v1/user/github',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.data.url) {
        window.location.href = response?.data.url;
        setGithubLoading(false);
      }
    } catch (error) {
      console.error('Google login failed', error);
    }
  };

  const handleMicrosoftLogin = async () => {
    try {
      setMicrosoftLoading(true);
      const response = await openApiRequest<{ url: string }>({
        method: 'get',
        url: '/api/v1/user/microsoftLogin',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.data.url) {
        window.location.href = response?.data.url;
        setMicrosoftLoading(false);
      }
    } catch (error) {
      console.error('Google login failed', error);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col gap-6">
      <Card className="relative h-full w-full overflow-hidden rounded-none p-0">
        <Logo />
        <CardContent className="grid h-full w-full overflow-hidden p-0 md:grid-cols-2">
          {/* Main container for form and social buttons */}
          <div className="relative flex h-full w-full flex-col justify-center p-6 md:p-8">
            {/* Login Form */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex w-full flex-col items-center justify-center gap-4"
            >
              <div className="grid w-full max-w-sm gap-1">
                <h1 className="mt mb-6 w-full text-left text-2xl font-bold">
                  Login
                </h1>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: {
                      value:
                        /^[a-zA-Z0-9]+([._-]?[a-zA-Z0-9]+)*@[a-zA-Z0-9]+(-?[a-zA-Z0-9]+)*(\.[a-zA-Z]{2,})+$/,
                      message: 'Enter a valid email address',
                    },
                    validate: (value) => {
                      // eslint-disable-next-line @typescript-eslint/no-unused-vars
                      const [_, domain] = value.split('@');
                      if (!domain || domain.split('.').length < 2) {
                        return 'Email domain must include a valid TLD';
                      }

                      const [name, tld] = domain.split('.');
                      if (name.length < 2) return 'Domain name is too short';
                      if (tld.length < 2)
                        return 'TLD must be at least 2 characters';

                      return true;
                    },
                  })}
                />
                {errors.email && (
                  <span className="text-xs text-red-500">
                    {errors.email.message}
                  </span>
                )}
              </div>

              <div className="grid w-full max-w-sm gap-1">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  placeholder="* * * * * *"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 6,
                      message: 'Invalid credentials',
                    },
                  })}
                />
                {errors.password && (
                  <span className="text-xs text-red-500">
                    {errors.password.message}
                  </span>
                )}
              </div>
              <div className="flex justify-end items-center w-full max-w-sm">
                <a
                  href="/recover-password"
                  className="text-xs font-medium hover:underline"
                  style={{ color: '#6841C6' }}
                >
                  Forgot password?
                </a>
              </div>

              <Button
                variant="secondary"
                type="submit"
                className="w-full max-w-sm"
              >
                {LoginLoading ? <Spinner /> : 'Login'}
              </Button>
            </form>

            {/* Social Login Section */}
            <div className="flex w-full flex-col items-center justify-center gap-4">
              <div className="after:border-border relative mt-3 w-full text-center text-sm">
                <span className="bg-background text-muted-foreground relative z-10 px-2">
                  Or continue with
                </span>
              </div>

              <div className="flex w-full max-w-sm flex-col gap-4">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleGoogleLogin}
                  // disabled={true}
                >
                  {googleLoading ? (
                    <Spinner />
                  ) : (
                    <>
                      <Image
                        src="/icon/google-icon-logo.svg"
                        alt="Google Logo"
                        width={20}
                        height={20}
                      />
                      Login with Google
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleGithubLogin}
                  // disabled={true}
                >
                  {githubLoading ? (
                    <Spinner />
                  ) : (
                    <>
                      <Image
                        src="/icon/github-icon-logo.svg"
                        alt="GitHub Logo"
                        width={20}
                        height={20}
                      />
                      Login with GitHub
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleMicrosoftLogin}
                  // disabled={true}
                >
                  {microsoftLoading ? (
                    <Spinner />
                  ) : (
                    <>
                      <Image
                        src="/icon/microsoft-icon-logo.svg"
                        alt="Microsoft Logo"
                        width={20}
                        height={20}
                      />
                      Login with Microsoft
                    </>
                  )}
                </Button>
              </div>

              <div className="text-center text-sm">
                Don&lsquo;t have an account?
                <a
                  href="/signup"
                  className="ml-1 font-bold underline underline-offset-4"
                  style={{ color: '#6841C6' }}
                >
                  Sign up
                </a>
              </div>
            </div>

            {/* Footer */}
            <div className="text-muted-foreground absolute right-0 bottom-4 left-0 flex justify-between px-6 text-xs">
              <span> TestUnity 2025</span>
              <div className="flex items-center gap-1">
                <Mail className="h-4 w-4" />
                <span>hello@testunity.io</span>
              </div>
            </div>
          </div>

          {/* Carousel Section */}
          <div className="relative hidden h-full w-full items-center justify-center overflow-hidden md:flex">
            <CarouselBanners />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
