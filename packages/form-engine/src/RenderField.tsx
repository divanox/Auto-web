'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { z } from 'zod';
import {
  generateDefaultValues,
  humanizeKey,
  unwrapSchema,
  type FieldMetaMap,
} from './schemaParser';

const INPUT_CLASS =
  'w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700';

interface RenderFieldProps {
  name: string;
  schema: z.ZodTypeAny;
  fieldMeta?: FieldMetaMap;
  metaKey?: string;
}

function getNestedError(errors: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = errors;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  if (current && typeof current === 'object' && 'message' in current) {
    const msg = (current as { message?: unknown }).message;
    return typeof msg === 'string' ? msg : undefined;
  }
  return undefined;
}

function ArrayField({
  name,
  itemSchema,
  label,
  fieldMeta,
}: {
  name: string;
  itemSchema: z.ZodTypeAny;
  label: string;
  fieldMeta?: FieldMetaMap;
}) {
  const { control, register, formState } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  const itemInfo = unwrapSchema(itemSchema);
  const isObjectItem = itemInfo.inner instanceof z.ZodObject;

  const handleAdd = () => {
    if (isObjectItem) {
      append(generateDefaultValues(itemInfo.inner));
    } else if (itemInfo.inner instanceof z.ZodNumber) {
      append(0);
    } else {
      append('');
    }
  };

  const errorMessage = getNestedError(formState.errors as Record<string, unknown>, name);

  return (
    <div className="sm:col-span-2 rounded-md border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-900">
          {label} <span className="font-normal text-slate-500">({fields.length})</span>
        </span>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Item
        </button>
      </div>

      {fields.length === 0 && (
        <p className="text-xs text-slate-500">No items yet. Click &ldquo;Add Item&rdquo; to create one.</p>
      )}

      <div className="flex flex-col gap-3">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="rounded border border-slate-200 bg-white p-3 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="text-xs font-mono text-slate-500">#{index + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Move up"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={index === fields.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() => remove(index)}
                  className="p-1 rounded text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {isObjectItem ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(
                  (itemInfo.inner as z.ZodObject<Record<string, z.ZodTypeAny>>).shape
                ).map(([subKey, subSchema]) => (
                  <RenderField
                    key={subKey}
                    name={`${name}.${index}.${subKey}`}
                    metaKey={subKey}
                    schema={subSchema}
                    fieldMeta={fieldMeta}
                  />
                ))}
              </div>
            ) : (
              <input
                type={itemInfo.inner instanceof z.ZodNumber ? 'number' : 'text'}
                {...register(
                  `${name}.${index}`,
                  itemInfo.inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
                )}
                className={INPUT_CLASS}
              />
            )}
          </div>
        ))}
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-red-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export function RenderField({ name, schema, fieldMeta, metaKey }: RenderFieldProps) {
  const { register, formState } = useFormContext();
  const keyForMeta = metaKey ?? name.split('.').pop() ?? name;
  const meta = fieldMeta?.[name] ?? fieldMeta?.[keyForMeta];

  if (meta?.hidden) return null;

  const { inner, optional } = unwrapSchema(schema);
  const label = meta?.label ?? humanizeKey(keyForMeta);
  const error = getNestedError(formState.errors as Record<string, unknown>, name);
  const colClass = meta?.colSpan === 2 ? 'sm:col-span-2' : '';

  if (inner instanceof z.ZodArray) {
    return (
      <ArrayField
        name={name}
        itemSchema={inner.element}
        label={label}
        fieldMeta={fieldMeta}
      />
    );
  }

  if (inner instanceof z.ZodObject) {
    return (
      <fieldset className="sm:col-span-2 rounded-md border border-slate-200 bg-slate-50/50 p-4 flex flex-col gap-3">
        <legend className="px-1.5 text-sm font-semibold text-slate-900">{label}</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Object.entries(inner.shape as Record<string, z.ZodTypeAny>).map(
            ([subKey, subSchema]) => (
              <RenderField
                key={subKey}
                name={`${name}.${subKey}`}
                metaKey={`${name}.${subKey}`}
                schema={subSchema}
                fieldMeta={fieldMeta}
              />
            )
          )}
        </div>
      </fieldset>
    );
  }

  if (inner instanceof z.ZodBoolean) {
    return (
      <div className={`flex items-start gap-2.5 pt-2 ${colClass}`}>
        <input
          id={`field-${name}`}
          type="checkbox"
          {...register(name)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
        />
        <div className="flex flex-col">
          <label htmlFor={`field-${name}`} className="text-sm font-medium text-slate-900">
            {label}
          </label>
          {meta?.description && (
            <span className="text-xs text-slate-500">{meta.description}</span>
          )}
        </div>
      </div>
    );
  }

  if (inner instanceof z.ZodEnum || meta?.widget === 'select') {
    const options =
      meta?.options ??
      (inner instanceof z.ZodEnum
        ? (inner.options as string[]).map((opt) => ({
            value: opt,
            label: humanizeKey(opt),
          }))
        : []);

    return (
      <div className={`flex flex-col gap-1.5 ${colClass}`}>
        <label htmlFor={`field-${name}`} className="text-sm font-medium text-slate-900">
          {label} {!optional && <span className="text-red-600">*</span>}
        </label>
        <select
          id={`field-${name}`}
          {...register(name)}
          aria-invalid={Boolean(error)}
          className={INPUT_CLASS}
        >
          {optional && <option value="">Select...</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {meta?.description && (
          <span className="text-xs text-slate-500">{meta.description}</span>
        )}
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (meta?.widget === 'textarea') {
    return (
      <div className={`flex flex-col gap-1.5 sm:col-span-2 ${colClass}`}>
        <label htmlFor={`field-${name}`} className="text-sm font-medium text-slate-900">
          {label} {!optional && <span className="text-red-600">*</span>}
        </label>
        <textarea
          id={`field-${name}`}
          rows={meta.rows ?? 3}
          placeholder={meta.placeholder}
          {...register(name)}
          aria-invalid={Boolean(error)}
          className={INPUT_CLASS}
        />
        {meta?.description && (
          <span className="text-xs text-slate-500">{meta.description}</span>
        )}
        {error && (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  }

  const inputType =
    meta?.widget === 'color'
      ? 'color'
      : meta?.widget === 'email'
        ? 'email'
        : meta?.widget === 'url'
          ? 'url'
          : meta?.widget === 'password'
            ? 'password'
            : inner instanceof z.ZodNumber
              ? 'number'
              : 'text';

  return (
    <div className={`flex flex-col gap-1.5 ${colClass}`}>
      <label htmlFor={`field-${name}`} className="text-sm font-medium text-slate-900">
        {label} {!optional && <span className="text-red-600">*</span>}
      </label>
      <input
        id={`field-${name}`}
        type={inputType}
        placeholder={meta?.placeholder}
        {...register(
          name,
          inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
        )}
        aria-invalid={Boolean(error)}
        className={
          inputType === 'color'
            ? 'h-10 w-24 cursor-pointer rounded border border-slate-300 bg-white p-1'
            : INPUT_CLASS
        }
      />
      {meta?.description && (
        <span className="text-xs text-slate-500">{meta.description}</span>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
