'use client';

import { Button } from '@/components/ui/button';
import { emailAtom } from '@/context/userEmailAtom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAtom } from 'jotai';
import { Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/form';
import Logo from '@/components/ui/logo';
import { openApiRequest } from '@/utils/api-resolver/api';
import Cookies from 'js-cookie';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const OTPInput = dynamic(
  () => import('@/components/otp-input').then((mod) => mod.OTPInput),
  { ssr: false }
);

const FormSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, {
    message: 'Only 6-digit numbers are allowed.',
  }),
});

type FormData = z.infer<typeof FormSchema>;

export default function VerifyEmailOtpPage() {
  const [emailState, setEmailState] = useAtom(emailAtom);
  const [userEmail, setUserEmail] = useState<string>('');
  const [timer, setTimer] = useState<number>(600); // 10 minutes in seconds
  const [isVerifyButtonDisabled, setIsVerifyButtonDisabled] =
    useState<boolean>(true);
  const [isResendButtonDisabled, setIsResendButtonDisabled] =
    useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const router = useRouter();

  useEffect(() => {
    const cookieEmail = Cookies.get('verification_email');

    if (cookieEmail) {
      setUserEmail(cookieEmail);
      if (!emailState?.email) {
        setEmailState({ email: cookieEmail });
      }
    } else if (emailState?.email) {
      setUserEmail(emailState.email);
    }
  }, [emailState, setEmailState]);

  const form = useForm<FormData>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      otp: '',
    },
    mode: 'onChange',
  });

  const otpValue = form.watch('otp');

  useEffect(() => {
    setIsVerifyButtonDisabled(otpValue.length !== 6);
  }, [otpValue]);

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;

    if (timer > 0) {
      // Disable the button when timer is running
      setIsResendButtonDisabled(true);

      interval = setInterval(() => {
        setTimer((prevTimer) => {
          // When 1 second remains, clear the interval
          if (prevTimer <= 1) {
            clearInterval(interval);
            // Enable the button when timer reaches 0
            setIsResendButtonDisabled(false);
            return 0;
          }
          return prevTimer - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    setIsSubmitting(true);
    try {
      // Check if we have an email to use
      if (!userEmail) {
        toast.error('Email not found. Please go back to signup.');
        return;
      }

      const response = await openApiRequest<{
        message: string;
        status: number;
      }>({
        method: 'post',
        url: '/api/v1/user/verifyEmail',
        headers: { 'Content-Type': 'application/json' },
        data: { otp: data.otp, email: userEmail },
      });

      const status = response?.status;

      if (status === 200) {
        // Clear the verification email cookie after successful verification
        Cookies.remove('verification_email');

        toast.success('OTP Verified');
        window.location.href = '/login';
      } else {
        toast.error(response?.data.message || 'Something went wrong');
      }
    } catch (error) {
      console.log(error);
      toast.error('An error occurred during OTP verification');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOTP = async () => {
    if (isResendButtonDisabled || isResending) return; // Prevent multiple clicks

    setIsResending(true);

    try {
      // Check if we have an email to use
      if (!userEmail) {
        toast.error('Email not found. Please go back to signup.');
        return;
      }

      const response = await openApiRequest<{
        message: string;
        status: number;
      }>({
        method: 'post',
        url: '/api/v1/user/resendOtp',
        headers: { 'Content-Type': 'application/json' },
        data: { email: userEmail },
      });

      if (response?.status === 200) {
        toast.success('OTP Sent successfully');
        // Reset timer to 10 minutes and disable the button
        setTimer(600);
        setIsResendButtonDisabled(true);
      } else {
        toast.error(response?.data.message || 'Something went wrong');
        // Only re-enable if timer has already reached 0
        if (timer === 0) {
          setIsResendButtonDisabled(false);
        }
      }
    } catch (error) {
      console.error('Error resending OTP:', error);
      toast.error('Failed to resend OTP. Please try again.');
      // Only re-enable if timer has already reached 0
      if (timer === 0) {
        setIsResendButtonDisabled(false);
      }
    } finally {
      setIsResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center p-4">
      <Logo />
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="w-full max-w-sm space-y-6"
        >
          <FormField
            control={form.control}
            name="otp"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel className="mb-4 text-2xl leading-none font-semibold tracking-normal !text-black dark:!text-white">
                  OTP Verification
                </FormLabel>
                <FormDescription className="font-body text-md leading-md text-left font-normal tracking-normal">
                  We have sent you OTP to verify your email. Please enter OTP &
                  complete your registration
                </FormDescription>

                <FormDescription className="font-body leading-sm mt-1.5 mb-3 text-left text-sm font-medium tracking-normal">
                  OTP is valid for 10 minutes only
                </FormDescription>
                <h1 className="font-body leading-sm text-sm font-medium tracking-normal text-gray-700">
                  OTP
                </h1>
                <FormControl>
                  <OTPInput {...field} maxLength={6} />
                </FormControl>
                <FormDescription className="flex items-center text-left text-sm">
                  <Button
                    type="button"
                    variant="link"
                    onClick={handleResendOTP}
                    className="m-0 ml-2 inline cursor-pointer border-0 bg-transparent p-0 text-left text-sm text-[#7F56D9] hover:underline"
                    disabled={isResendButtonDisabled}
                  >
                    {isResending ? 'Sending...' : 'Resend OTP'}
                  </Button>
                  <span className="ml-1">({formatTime(timer)})</span>
                </FormDescription>
                {/* <FormMessage /> */}
              </FormItem>
            )}
          />
          <Button
            variant="secondary"
            type="submit"
            className="w-full"
            disabled={isVerifyButtonDisabled}
          >
            {isSubmitting ? 'Verifying...' : 'Verify'}
          </Button>
          <FormDescription className="font-body leading-sm mt-1.5 mb-3 text-center text-sm font-medium tracking-normal">
            Already have an account?
            <Button
              type="button"
              variant="link"
              onClick={() => router.push('/login')}
              className="font-family-body leading-sm m-0 ml-2 inline cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-normal tracking-normal text-[#7F56D9] hover:underline"
            >
              Login
            </Button>
          </FormDescription>
        </form>
      </Form>
      <div className="text-muted-foreground absolute right-0 bottom-4 left-0 flex justify-between px-6 text-xs">
        <span> TestUnity 2025</span>
        <div className="flex items-center gap-1">
          <Mail className="h-4 w-4" />
          <span>hello@testunity.io</span>
        </div>
      </div>
    </div>
  );
}
