'use client';

import {
  createContext,
  useContext,
  type ComponentPropsWithoutRef,
  type ComponentType,
  type ReactNode,
} from 'react';

export interface FormSelectOption {
  value: string;
  label: string;
}

export interface FormUIPrimitives {
  Button?: ComponentType<
    ComponentPropsWithoutRef<'button'> & {
      variant?: 'default' | 'brand' | 'outline' | 'ghost' | 'destructive';
      size?: 'default' | 'sm' | 'xs' | 'icon-sm';
    }
  >;
  Input?: ComponentType<ComponentPropsWithoutRef<'input'>>;
  Textarea?: ComponentType<ComponentPropsWithoutRef<'textarea'>>;
  Label?: ComponentType<ComponentPropsWithoutRef<'label'>>;
  Checkbox?: ComponentType<{
    id?: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
    className?: string;
  }>;
  Select?: ComponentType<{
    id?: string;
    value: string;
    onValueChange: (value: string) => void;
    options: FormSelectOption[];
    placeholder?: string;
    disabled?: boolean;
  }>;
}

const FormUIContext = createContext<FormUIPrimitives>({});

export function FormEngineUIProvider({
  primitives,
  children,
}: {
  primitives: FormUIPrimitives;
  children: ReactNode;
}) {
  return <FormUIContext.Provider value={primitives}>{children}</FormUIContext.Provider>;
}

export function useFormUI(): FormUIPrimitives {
  return useContext(FormUIContext);
}
