'use client';

import { useEffect, type ReactNode } from 'react';
import { FormProvider, useForm, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';
import { RenderField } from './RenderField';
import {
  generateDefaultValues,
  type FieldMetaMap,
} from './schemaParser';
import { useFormUI } from './uiContext';

export interface DynamicFormProps<T extends z.ZodObject<Record<string, z.ZodTypeAny>>> {
  schema: T;
  initialValues?: Partial<z.infer<T>>;
  onSubmit: (data: z.infer<T>) => Promise<void> | void;
  onValuesChange?: (values: Record<string, unknown>, isDirty: boolean) => void;
  fieldMeta?: FieldMetaMap;
  title?: string;
  description?: string;
  submitLabel?: string;
  submitting?: boolean;
  serverErrors?: Record<string, string>;
  className?: string;
  columns?: 1 | 2;
  onCancel?: () => void;
  extraContent?: ReactNode;
  formId?: string;
  hideFooter?: boolean;
  submitVariant?: 'default' | 'brand' | 'outline' | 'destructive';
}

/**
 * Upgraded, decoupled DynamicForm (ported from amitksingh0880/zod-based-form):
 * - Injects host shadcn/ui primitives cleanly via FormEngineUIProvider
 * - Supports initialValues, serverErrors, live onValuesChange, 1 or 2 column layout
 * - Supports nested objects, reorderable arrays, selects, colors, checkboxes
 * - Zero coupling to Auto-web, MongoDB, or Next.js
 */
export function DynamicForm<T extends z.ZodObject<Record<string, z.ZodTypeAny>>>({
  schema,
  initialValues,
  onSubmit,
  onValuesChange,
  fieldMeta,
  title,
  description,
  submitLabel = 'Save Changes',
  submitting = false,
  serverErrors,
  className,
  columns = 2,
  onCancel,
  extraContent,
  formId,
  hideFooter = false,
  submitVariant = 'brand',
}: DynamicFormProps<T>) {
  const ui = useFormUI();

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
    watch,
    formState: { isSubmitting, isDirty },
  } = methods;

  useEffect(() => {
    reset({
      ...generateDefaultValues(schema),
      ...(initialValues ?? {}),
    });
  }, [schema, initialValues, reset]);

  useEffect(() => {
    if (!onValuesChange) return;
    const subscription = watch((values) => {
      onValuesChange(values as Record<string, unknown>, true);
    });
    return () => subscription.unsubscribe();
  }, [watch, onValuesChange]);

  useEffect(() => {
    if (!serverErrors) return;
    for (const [key, message] of Object.entries(serverErrors)) {
      if (message) {
        setError(key as Path<FieldValues>, { type: 'server', message });
      }
    }
  }, [serverErrors, setError]);

  const busy = submitting || isSubmitting;
  const ActionButton = ui.Button;
  void isDirty;

  return (
    <FormProvider {...methods}>
      <form
        id={formId}
        onSubmit={handleSubmit(async (values) => {
          await onSubmit(values as z.infer<T>);
        })}
        noValidate
        className={
          className ??
          'rounded-lg border border-slate-200 bg-white p-5 flex flex-col gap-5 shadow-sm'
        }
      >
        {(title || description) && (
          <div className="flex flex-col gap-1 pb-3 border-b border-slate-100">
            {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
            {description && <p className="text-xs text-slate-500">{description}</p>}
          </div>
        )}

        <div className={columns === 2 ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'grid grid-cols-1 gap-3.5'}>
          {Object.entries(schema.shape).map(([key, fieldSchema]) => (
            <RenderField
              key={key}
              name={key}
              schema={fieldSchema}
              fieldMeta={fieldMeta}
              columns={columns}
            />
          ))}
        </div>

        {extraContent}

        {!hideFooter && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            {onCancel &&
              (ActionButton ? (
                <ActionButton type="button" variant="outline" size="sm" onClick={onCancel}>
                  Cancel
                </ActionButton>
              ) : (
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              ))}
            {ActionButton ? (
              <ActionButton type="submit" variant={submitVariant} size="sm" disabled={busy}>
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{busy ? 'Saving...' : submitLabel}</span>
              </ActionButton>
            ) : (
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:opacity-60"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{busy ? 'Saving...' : submitLabel}</span>
              </button>
            )}
          </div>
        )}
      </form>
    </FormProvider>
  );
}
