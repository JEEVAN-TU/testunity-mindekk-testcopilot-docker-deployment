// components/CustomSelectInput.tsx
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Control, Controller } from 'react-hook-form';

export interface Option {
  label: string;
  value: string;
}

interface CustomSelectInputProps {
  name: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
  options: Option[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rules?: Record<string, any>;
}

export function CustomSelectInput({
  name,
  control,
  options,
  placeholder = 'Select an Option',
  className = '',
  disabled = false,
  rules = {},
}: CustomSelectInputProps) {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <div className="space-y-1">
          <Select
            value={field.value}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger
              className={`
                relative flex items-center justify-between
                w-full h-12 px-4
                border rounded-lg text-sm
                ${fieldState.error ? 'border-red-500' : 'border-gray-300'}
                ${disabled ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'text-gray-700'}
                transition
                focus:outline-none
                ${!disabled && 'focus-visible:border-[#7F56D9] focus-visible:ring-[1px] focus-visible:ring-[#7F56D9]/50'}
                ${!disabled && 'focus:border-[#7F56D9] focus:ring-[1px] focus:ring-[#7F56D9]/50'}
                [&[data-state=open]>svg]:rotate-180
                ${className}
              `}
            >
              <SelectValue
                placeholder={placeholder}
                className="text-gray-500"
              />
            </SelectTrigger>

            <SelectContent className="w-full mt-1 bg-white rounded-lg shadow-md p-1">
              <SelectGroup>
                {options.map((opt) => (
                  <SelectItem
                    key={opt.value}
                    value={opt.value}
                    className="
                      text-sm text-gray-800
                      px-4 py-2
                      rounded-md
                      cursor-pointer select-none
                      data-[highlighted]:bg-gray-100
                    "
                  >
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {fieldState.error && (
            <p className="text-sm text-red-500">{fieldState.error.message}</p>
          )}
        </div>
      )}
    />
  );
}
