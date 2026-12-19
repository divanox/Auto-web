'use client';

import type { ReactNode } from 'react';
import { FormEngineUIProvider } from '@autoweb/form-engine';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export function FormEngineProvider({ children }: { children: ReactNode }) {
  return (
    <FormEngineUIProvider
      primitives={{
        Button: ({ variant = 'default', size = 'default', ...props }) => (
          <Button variant={variant} size={size} {...props} />
        ),
        Input,
        Textarea,
        Label,
        Checkbox: ({ id, checked, onCheckedChange, disabled, className }) => (
          <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(val) => onCheckedChange(val === true)}
            disabled={disabled}
            className={className}
          />
        ),
        Select: ({ id, value, onValueChange, options, placeholder, disabled }) => (
          <Select value={value} onValueChange={onValueChange} disabled={disabled}>
            <SelectTrigger id={id}>
              <SelectValue placeholder={placeholder ?? 'Select...'} />
            </SelectTrigger>
            <SelectContent>
              {options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ),
      }}
    >
      {children}
    </FormEngineUIProvider>
  );
}
