'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Mail } from 'lucide-react'
import { useAtom } from 'jotai'
import { useRouter } from 'next/navigation'
import { emailAtom } from '@/context/userEmailAtom'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from '@/components/ui/form'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp'
import { openApiRequest } from '@/utils/api-resolver/api'
import { useEffect, useState } from 'react'
import Cookies from 'js-cookie'

const FormSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, {
    message: 'Only 6-digit numbers are allowed.',
  }),
})

type FormData = z.infer<typeof FormSchema>

export default function OtpForm() {
  const [emailState, setEmailState] = useAtom(emailAtom)
  const [userEmail, setUserEmail] = useState<string>('')
  const [timer, setTimer] = useState<number>(600) // 10 minutes in seconds
  const [isVerifyButtonDisabled, setIsVerifyButtonDisabled] = useState<boolean>(true)
  const [isResendButtonDisabled, setIsResendButtonDisabled] = useState<boolean>(true)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isResending, setIsResending] = useState<boolean>(false)
  const router = useRouter()

  useEffect(() => {
    // Client-side only code
    const cookieEmail = Cookies.get('verification_email')
    if (cookieEmail) {
      setUserEmail(cookieEmail)
      if (!emailState?.email) {
        setEmailState({ email: cookieEmail })
      }
    } else if (emailState?.email) {
      setUserEmail(emailState.email)
    }
  }, [emailState, setEmailState])

  const form = useForm<FormData>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      otp: '',
    },
    mode: 'onChange',
  })

  const otpValue = form.watch('otp')

  useEffect(() => {
    setIsVerifyButtonDisabled(otpValue.length !== 6)
  }, [otpValue])

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined

    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1)
      }, 1000)
    }

    if (timer <= 540) {
      setIsResendButtonDisabled(false)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [timer])

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    try {
      if (!userEmail) {
        toast.error('Email not found. Please go back to signup.')
        return
      }

      const response = await openApiRequest<{
        message: string
        status: number
      }>({
        method: 'post',
        url: '/api/v1/user/verifyEmail',
        headers: { 'Content-Type': 'application/json' },
        data: { otp: data.otp, email: userEmail },
      })

      if (response?.status === 200) {
        Cookies.remove('verification_email')
        toast.success('Email verified successfully')
        router.push('/login')
      } else {
        toast.error(response?.data.message || 'Something went wrong')
      }
    } catch (error) {
      console.error(error)
      toast.error('An error occurred during OTP verification')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResendOTP = async () => {
    setIsResending(true)
    try {
      if (!userEmail) {
        toast.error('Email not found. Please go back to signup.')
        return
      }

      const response = await openApiRequest<{
        message: string
        status: number
      }>({
        method: 'post',
        url: '/api/v1/user/resendOtp',
        headers: { 'Content-Type': 'application/json' },
        data: { email: userEmail },
      })

      if (response?.status === 200) {
        toast.success('OTP sent successfully')
        setTimer(600)
        setIsResendButtonDisabled(true)
      } else {
        toast.error(response?.data.message || 'Failed to resend OTP')
      }
    } catch (error) {
      console.error(error)
      toast.error('Failed to resend OTP')
    } finally {
      setIsResending(false)
    }
  }

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const handleBackToLogin = () => {
    setEmailState({ email: '' })
    Cookies.remove('verification_email')
    router.push('/login')
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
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
                  <InputOTP maxLength={6} {...field} className="w-full">
                    <InputOTPGroup className="flex w-full justify-between gap-2">
                      {[...Array(6)].map((_, index) => (
                        <InputOTPSlot
                          key={index}
                          index={index}
                          inputMode="numeric"
                          className={`h-12 flex-1 rounded-md border text-center text-lg`}
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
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
              </FormItem>
            )}
          />
          <Button
            variant="secondary"
            type="submit"
            className="w-full"
            disabled={isVerifyButtonDisabled || isSubmitting}
          >
            {isSubmitting ? 'Verifying...' : 'Verify'}
          </Button>
          <FormDescription className="font-body leading-sm mt-1.5 mb-3 text-center text-sm font-medium tracking-normal">
            Already have an account?
            <Button
              type="button"
              variant="link"
              onClick={handleBackToLogin}
              className="font-family-body leading-sm m-0 ml-2 inline cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-normal tracking-normal text-[#7F56D9] hover:underline"
            >
              Login
            </Button>
          </FormDescription>
        </form>
      </Form>
      <div className="text-muted-foreground absolute right-0 bottom-4 left-0 flex justify-between px-6 text-xs">
        <span>© TestUnity 2025</span>
        <div className="flex items-center gap-1">
          <Mail className="h-4 w-4" />
          <span>hello@testunity.io</span>
        </div>
      </div>
    </div>
  )
}
