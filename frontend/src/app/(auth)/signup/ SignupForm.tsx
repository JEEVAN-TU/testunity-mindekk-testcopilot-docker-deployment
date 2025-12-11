'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/ui/logo';
import { PasswordInput } from '@/components/ui/PasswordInput';
import Spinner from '@/components/ui/spinner';
import { emailAtom } from '@/context/userEmailAtom';
import { cn } from '@/lib/utils';
import { openApiRequest } from '@/utils/api-resolver/api';
import { useSetAtom } from 'jotai';
import Cookies from 'js-cookie';
import { Mail } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { CarouselBanners } from './carousel';

interface FormData {
  name: string;
  email: string;
  password: string;
}

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const setEmail = useSetAtom(emailAtom);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>();
  const router = useRouter();

  const onSubmit = async (data: FormData) => {
    setSignupLoading(true);
    try {
      const response = await openApiRequest<{
        message: string;
        user?: {
          name: string;
          email: string;
          password: string;
          _id: string;
          createdAt: string;
          updatedAt: string;
          __v: number;
        };
        userId?: string;
      }>({
        method: 'post',
        url: '/api/v1/user/signup',
        data: { ...data },
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 201 || response?.status === 200) {
        toast.success(
          response?.data.message ||
            'Verification OTP has been sent to your email'
        );
        Cookies.set('verification_email', data.email, { expires: 1 }); // Expires in 1 day
        setEmail({ email: data.email });
        router.replace('/verify-email-otp');
      } else {
        toast.error(response?.data.message || 'Something went wrong');
      }
    } catch (errors) {
      console.error('Signup error:', errors);
      toast.error('Failed to process signup. Please try again.');
    } finally {
      setSignupLoading(false);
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
    <div
      className={cn('flex h-screen w-screen flex-col gap-6', className)}
      {...props}
    >
      <Card className="relative h-full w-full overflow-hidden rounded-none p-0">
        <Logo />
        <CardContent className="grid h-full w-full p-0 md:grid-cols-2">
          {/* Login Form Section */}
          <div className="relative flex h-full w-full flex-col justify-center p-6 md:p-8">
            <div className="flex w-full flex-col items-center justify-center gap-4">
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex w-full flex-col items-center gap-4"
              >
                <div className="grid w-full max-w-sm gap-1">
                  <h1 className="mb-4 w-full text-left text-2xl font-bold">
                    Signup
                  </h1>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your name"
                    {...register('name', { required: 'Name is required' })}
                  />
                  {errors.name && (
                    <span className="text-xs text-red-500">
                      {errors.name.message}
                    </span>
                  )}
                </div>

                <div className="grid w-full max-w-sm gap-1">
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
                        message: 'Password must be at least 6 characters long',
                      },
                      maxLength: {
                        value: 64,
                        message: 'Password cannot exceed 64 characters',
                      },
                      validate: (value) => {
                        if (!/[A-Z]/.test(value)) {
                          return 'Include at least one uppercase letter (A-Z)';
                        }
                        if (!/[a-z]/.test(value)) {
                          return 'Include at least one lowercase letter (a-z)';
                        }
                        if (!/[0-9]/.test(value)) {
                          return 'Include at least one number (0-9)';
                        }
                        if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) {
                          return 'Include at least one special character (!@#$...)';
                        }
                        if (/\s/.test(value)) {
                          return 'No spaces allowed in the password';
                        }
                        return true;
                      },
                    })}
                  />
                  {errors.password && (
                    <span className="text-xs text-red-500">
                      {errors.password.message}
                    </span>
                  )}
                </div>

                <Button
                  variant="secondary"
                  type="submit"
                  className="w-full max-w-sm"
                >
                  {signupLoading ? <Spinner /> : `Get Started`}
                </Button>
              </form>

              <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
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
                    <div className="flex w-full items-center justify-center gap-2">
                      <Image
                        src="/icon/google-icon-logo.svg"
                        alt="Google Logo"
                        width={20}
                        height={20}
                      />
                      <span>Signup with Google</span>
                    </div>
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
                    <div className="flex w-full items-center justify-center gap-2">
                      <Image
                        src="/icon/github-icon-logo.svg"
                        alt="GitHub Logo"
                        width={20}
                        height={20}
                      />
                      <span>Signup with GitHub</span>
                    </div>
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
                    <div className="flex w-full items-center justify-center gap-2">
                      <Image
                        src="/icon/microsoft-icon-logo.svg"
                        alt="Microsoft Logo"
                        width={20}
                        height={20}
                      />
                      <span>Signup with Microsoft</span>
                    </div>
                  )}
                </Button>
              </div>
              <div className="text-center text-sm">
                Already have an account?
                <a
                  href="/login"
                  className="ml-1 font-bold underline underline-offset-4"
                  style={{ color: '#6841C6' }}
                >
                  Login
                </a>
              </div>
            </div>

            {/* Footer inside input section */}
            <div className="text-muted-foreground absolute right-0 bottom-4 left-0 flex justify-between px-6 text-xs">
              <span> 2025</span>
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
