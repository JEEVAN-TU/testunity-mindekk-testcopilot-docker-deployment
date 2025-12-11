'use client';

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';

export function OTPInput({
  maxLength = 6,
  ...props
}: React.ComponentProps<typeof InputOTP>) {
  return (
    <InputOTP maxLength={maxLength} {...props}>
      <InputOTPGroup className="flex w-full justify-between gap-2">
        {[...Array(maxLength)].map((_, index) => (
          <InputOTPSlot
            key={index}
            index={index}
            inputMode="numeric"
            className="h-12 flex-1 rounded-md border text-center text-lg"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
