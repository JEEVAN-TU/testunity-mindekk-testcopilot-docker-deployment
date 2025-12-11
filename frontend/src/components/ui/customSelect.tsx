import * as React from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type Option = {
  label: string;
  value: string;
};

type CustomSelectProps = {
  options: Option[];
  label?: string;
  placeholder?: string;
  className?: string;
  onChange?: (value: string) => void;
  value?: string;
  defaultValue?: string;
};

export function CustomSelect({
  options,
  label,
  placeholder = 'Select an option',
  className = 'w-[180px]',
  onChange,
  value,
  defaultValue,
}: CustomSelectProps): React.ReactElement {
  return (
    <Select onValueChange={onChange} value={value} defaultValue={defaultValue}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {label && <SelectLabel>{label}</SelectLabel>}
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
