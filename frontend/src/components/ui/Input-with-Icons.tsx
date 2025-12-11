import * as React from 'react'
import { cn } from '@/lib/utils'
import { Input } from './input'

interface InputWithIconsProps extends React.ComponentProps<'input'> {
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  onChangeValue?: (value: string) => void
}

const InputWithIcons = React.forwardRef<HTMLInputElement, InputWithIconsProps>(
  ({ className, type, leftIcon, rightIcon, onChangeValue, ...props }, ref) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      props.onChange?.(e)
      onChangeValue?.(e.target.value)
    }

    return (
      <div className="relative flex items-center">
        <Input
          ref={ref}
          type={type}
          onChange={handleChange}
          className={cn(
            'border-input h-10 w-full rounded-md border bg-white text-base shadow-sm transition-all outline-none',
            'placeholder:text-muted-foreground',
            'focus:ring-ring focus:border-ring focus:ring-2',
            leftIcon ? 'pl-10' : 'pl-3',
            rightIcon ? 'pr-10' : 'pr-3',
            className
          )}
          {...props}
        />

        {leftIcon && (
          <div className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-500">
            {leftIcon}
          </div>
        )}

        {rightIcon && (
          <div className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-500">
            {rightIcon}
          </div>
        )}
      </div>
    )
  }
)

InputWithIcons.displayName = 'InputWithIcons'

export { InputWithIcons }
