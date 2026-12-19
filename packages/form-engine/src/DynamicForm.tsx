'use client';

import { useEffect } from 'react';
import { FormProvider, useForm, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';
import { RenderField } from './RenderField';
import {
  generateDefaultValues,
  type FieldMetaMap,
} from './schemaParser';

export interface DynamicFormProps<T extends z.ZodObject<Record<string, z.ZodTypeAny>>> {
  schema: T;
  initialValues?: Partial<z.infer<T>>;
  onSubmit: (data: z.infer<T>) => Promise<void> | void;
  fieldMeta?: FieldMetaMap;
  title?: string;
  description?: string;
  submitLabel?: string;
  submitting?: boolean;
  serverErrors?: Record<string, string>;
  className?: string;
  onCancel?: () => void;
}

/**
 * Upgraded, decoupled DynamicForm (ported from amitksingh0880/zod-based-form):
 * - Fixed React Hook call ordering (no hooks after early returns)
 * - Supports initialValues for CMS record editing
 * - Supports serverErrors mapped cleanly onto fields
 * - Supports nested objects, dynamic arrays, selects, colors, checkboxes
 * - Zero coupling to Auto-web, MongoDB, or Next.js
 */
export function DynamicForm<T extends z.ZodObject<Record<string, z.ZodTypeAny>>>({
  schema,
  initialValues,
  onSubmit,
  fieldMeta,
  title,
  description,
  submitLabel = 'Save Changes',
  submitting = false,
  serverErrors,
  className,
  onCancel,
}: DynamicFormProps<T>) {
  const computedDefaults = {
    ...generateDefaultValues(schema),
    ...(initialValues ?? {}),
  } as FieldValues;

  const methods = useForm<FieldValues>({
    resolver: zodResolver(schema),
    defaultValues: computedDefaults,
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = methods;

  useEffect(() => {
    reset({
      ...generateDefaultValues(schema),
      ...(initialValues ?? {}),
    });
  }, [schema, initialValues, reset]);

  useEffect(() => {
    if (!serverErrors) return;
    for (const [key, message] of Object.entries(serverErrors)) {
      if (message) {
        setError(key as Path<FieldValues>, { type: 'server', message });
      }
    }
  }, [serverErrors, setError]);

  const busy = submitting || isSubmitting;

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={handleSubmit(async (values) => {
          await onSubmit(values as z.infer<T>);
        })}
        noValidate
        className={
          className ??
          'rounded-lg border border-slate-200 bg-white p-6 flex flex-col gap-5'
        }
      >
        {(title || description) && (
          <div className="flex flex-col gap-1 pb-3 border-b border-slate-100">
            {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
            {description && <p className="text-sm text-slate-500">{description}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(schema.shape).map(([key, fieldSchema]) => (
            <RenderField
              key={key}
              name={key}
              schema={fieldSchema}
              fieldMeta={fieldMeta}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded bg-[#0037B0] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{busy ? 'Saving...' : submitLabel}</span>
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
