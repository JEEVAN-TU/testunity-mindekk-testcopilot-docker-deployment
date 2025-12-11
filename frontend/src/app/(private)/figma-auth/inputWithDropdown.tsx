'use client'

import { useState, useRef, useEffect, forwardRef } from 'react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ChevronDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import Spinner from '@/components/ui/spinner'

interface InputWithDropdownProps {
  isLoading: boolean
  options?: string[]
  placeholder?: string
  className?: string
  onValueChange?: (value: string) => void
  value?: string
  name?: string
  onChange?: (e: { target: { name: string; value: string } }) => void
  onBlur?: () => void
}

export const InputWithDropdown = forwardRef<
  HTMLInputElement,
  InputWithDropdownProps
>(
  (
    {
      isLoading = false,
      options = ['Option 1', 'Option 2'],
      placeholder = 'Type or select...',
      className = '',
      onValueChange,
      value: controlledValue,
      name,
      onChange,
      onBlur,
      ...props
    },
    ref
  ) => {
    const [open, setOpen] = useState(false)
    const [inputValue, setInputValue] = useState(controlledValue || '')
    const inputRef = useRef<HTMLInputElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const [dropdownWidth, setDropdownWidth] = useState<number | undefined>(
      undefined
    )
    const [filteredOptions, setFilteredOptions] = useState<string[]>(options)
    const [internalOptions, setInternalOptions] = useState<string[]>(options)

    useEffect(() => {
      if (inputRef.current) {
        setDropdownWidth(inputRef.current.offsetWidth)
      }
    }, [open])

    // Initialize options from props
    useEffect(() => {
      setInternalOptions(options)
      setFilteredOptions(options)
    }, [options])

    // Handle controlled component behavior
    useEffect(() => {
      if (controlledValue !== undefined && controlledValue !== inputValue) {
        setInputValue(controlledValue)
      }
    }, [controlledValue, inputValue])

    const handleSelect = (option: string) => {
      setInputValue(option)

      // Call both callback handlers for compatibility
      onValueChange?.(option)

      if (onChange && name) {
        onChange({ target: { name, value: option } })
      }

      setOpen(false)
      inputRef.current?.focus()
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setInputValue(value)

      // Call both callback handlers for compatibility
      onValueChange?.(value)

      if (onChange && name) {
        onChange({ target: { name, value } })
      }

      // Filter options based on input
      if (value) {
        const filtered = internalOptions.filter((option) =>
          option.toLowerCase().includes(value.toLowerCase())
        )
        setFilteredOptions(filtered)
      } else {
        setFilteredOptions(internalOptions)
      }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (
        e.key === 'Enter' &&
        inputValue &&
        !internalOptions.includes(inputValue)
      ) {
        const newOptions = [...internalOptions, inputValue]
        setInternalOptions(newOptions)
        setFilteredOptions(newOptions)
        setOpen(false)

        // Prevent form submission
        e.preventDefault()
      }
    }

    const clearInput = () => {
      setInputValue('')
      onValueChange?.('')

      if (onChange && name) {
        onChange({ target: { name, value: '' } })
      }

      setFilteredOptions(internalOptions)
      inputRef.current?.focus()
    }

    const isNewOption = inputValue && !internalOptions.includes(inputValue)

    return (
      <div className={cn('relative w-full', className)} ref={containerRef}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="relative w-full">
              <Input
                ref={(node) => {
                  // Handle both the forwarded ref and the internal ref
                  if (typeof ref === 'function') {
                    ref(node)
                  } else if (ref) {
                    ref.current = node
                  }
                  inputRef.current = node
                }}
                value={inputValue}
                name={name}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onBlur={onBlur}
                placeholder={placeholder}
                className="pr-10"
                onClick={() => setOpen(true)}
                {...props}
              />
              <Button
                variant="ghost"
                type="button"
                size="icon"
                className="absolute top-0 right-0 h-9 w-9 rounded-l-none hover:bg-transparent"
                onClick={(e) => {
                  e.preventDefault()
                  setOpen(!open)
                }}
              >
                <ChevronDown
                  className={cn(
                    'h-4 w-4 transition-transform',
                    open ? 'rotate-180' : ''
                  )}
                />
              </Button>
            </div>
          </PopoverTrigger>

          <PopoverContent
            className="p-0"
            align="center"
            side="bottom"
            sideOffset={4}
            alignOffset={0}
            avoidCollisions={false}
            style={{
              width: dropdownWidth,
            }}
          >
            <div className="max-h-60 overflow-y-auto">
              {/* Show "Add new option" if input doesn't match any existing option */}
              {isNewOption && (
                <div
                  className="hover:bg-accent text-primary flex cursor-pointer items-center px-4 py-2 text-sm font-medium"
                  onClick={() => {
                    const newOptions = [...internalOptions, inputValue]
                    setInternalOptions(newOptions)
                    handleSelect(inputValue)
                  }}
                >
                  <span className="mr-1">+</span> Add &quot;{inputValue}
                </div>
              )}

              {/* Show filtered options */}
              {filteredOptions.length > 0
                ? filteredOptions.map((option) => (
                    <div
                      key={option}
                      className={cn(
                        'hover:bg-accent cursor-pointer px-4 py-2 text-sm',
                        inputValue === option ? 'bg-accent font-medium' : ''
                      )}
                      onClick={() => handleSelect(option)}
                    >
                      {option}
                    </div>
                  ))
                : !isNewOption && (
                    <div className="text-muted-foreground px-4 py-2 text-sm">
                      No options found
                    </div>
                  )}
            </div>
          </PopoverContent>
        </Popover>

        {inputValue && (
          <Button
            variant="ghost"
            type="button"
            size="icon"
            className="absolute top-0 right-8 h-9 w-9 hover:bg-transparent"
            onClick={(e) => {
              e.preventDefault()
              clearInput()
            }}
          >
            {isLoading ? (
              <div className="scale-75">
                <Spinner size="sm" />
              </div>
            ) : (
              <X className="h-4 w-4 opacity-50 hover:opacity-100" />
            )}
          </Button>
        )}
      </div>
    )
  }
)

InputWithDropdown.displayName = 'InputWithDropdown'
