'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { z } from 'zod';
import {
  generateDefaultValues,
  humanizeKey,
  unwrapSchema,
  type FieldMetaMap,
} from './schemaParser';
import { useFormUI } from './uiContext';

const DEFAULT_INPUT_CLASS =
  'flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-50';

interface RenderFieldProps {
  name: string;
  schema: z.ZodTypeAny;
  fieldMeta?: FieldMetaMap;
  metaKey?: string;
  columns?: 1 | 2;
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
  columns = 2,
}: {
  name: string;
  itemSchema: z.ZodTypeAny;
  label: string;
  fieldMeta?: FieldMetaMap;
  columns?: 1 | 2;
}) {
  const ui = useFormUI();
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
  const spanClass = columns === 2 ? 'sm:col-span-2' : '';

  const ActionButton = ui.Button;
  const InputComp = ui.Input;

  return (
    <div className={`${spanClass} rounded-md border border-slate-200 bg-slate-50/70 p-3 flex flex-col gap-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900">
          {label} <span className="font-normal text-slate-500">({fields.length})</span>
        </span>
        {ActionButton ? (
          <ActionButton type="button" variant="outline" size="xs" onClick={handleAdd}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </ActionButton>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        )}
      </div>

      {fields.length === 0 && (
        <p className="text-xs text-slate-500">No items yet. Click &ldquo;Add Item&rdquo; to create one.</p>
      )}

      <div className="flex flex-col gap-2.5">
        {fields.map((field, index) => (
          <div
            key={field.id}
            className="rounded-md border border-slate-200 bg-white p-3 flex flex-col gap-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <span className="text-[11px] font-mono text-slate-500">#{index + 1}</span>
              <div className="flex items-center gap-1">
                {ActionButton ? (
                  <>
                    <ActionButton
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Move up"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </ActionButton>
                    <ActionButton
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Move down"
                      disabled={index === fields.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </ActionButton>
                    <ActionButton
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Remove item"
                      onClick={() => remove(index)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </ActionButton>
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </div>
            </div>

            {isObjectItem ? (
              <div className={columns === 2 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-2.5'}>
                {Object.entries(
                  (itemInfo.inner as z.ZodObject<Record<string, z.ZodTypeAny>>).shape
                ).map(([subKey, subSchema]) => (
                  <RenderField
                    key={subKey}
                    name={`${name}.${index}.${subKey}`}
                    metaKey={subKey}
                    schema={subSchema}
                    fieldMeta={fieldMeta}
                    columns={columns}
                  />
                ))}
              </div>
            ) : InputComp ? (
              <InputComp
                type={itemInfo.inner instanceof z.ZodNumber ? 'number' : 'text'}
                {...register(
                  `${name}.${index}`,
                  itemInfo.inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
                )}
              />
            ) : (
              <input
                type={itemInfo.inner instanceof z.ZodNumber ? 'number' : 'text'}
                {...register(
                  `${name}.${index}`,
                  itemInfo.inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
                )}
                className={DEFAULT_INPUT_CLASS}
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

export function RenderField({
  name,
  schema,
  fieldMeta,
  metaKey,
  columns = 2,
}: RenderFieldProps) {
  const ui = useFormUI();
  const { register, control, formState } = useFormContext();
  const keyForMeta = metaKey ?? name.split('.').pop() ?? name;
  const meta = fieldMeta?.[name] ?? fieldMeta?.[keyForMeta];

  if (meta?.hidden) return null;

  const { inner, optional } = unwrapSchema(schema);
  const label = meta?.label ?? humanizeKey(keyForMeta);
  const error = getNestedError(formState.errors as Record<string, unknown>, name);
  const colClass = columns === 2 && meta?.colSpan === 2 ? 'sm:col-span-2' : '';

  const LabelComp = ui.Label;
  const InputComp = ui.Input;
  const TextareaComp = ui.Textarea;
  const CheckboxComp = ui.Checkbox;
  const SelectComp = ui.Select;

  const renderLabel = (required?: boolean) =>
    LabelComp ? (
      <LabelComp htmlFor={`field-${name}`}>
        {label} {required && <span className="text-red-600">*</span>}
      </LabelComp>
    ) : (
      <label htmlFor={`field-${name}`} className="text-xs font-medium text-slate-900">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
    );

  if (inner instanceof z.ZodArray) {
    return (
      <ArrayField
        name={name}
        itemSchema={inner.element}
        label={label}
        fieldMeta={fieldMeta}
        columns={columns}
      />
    );
  }

  if (inner instanceof z.ZodObject) {
    return (
      <fieldset
        className={`${columns === 2 ? 'sm:col-span-2' : ''} rounded-md border border-slate-200 bg-slate-50/50 p-3 flex flex-col gap-3`}
      >
        <legend className="px-1.5 text-xs font-semibold text-slate-900">{label}</legend>
        <div className={columns === 2 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
          {Object.entries(inner.shape as Record<string, z.ZodTypeAny>).map(
            ([subKey, subSchema]) => (
              <RenderField
                key={subKey}
                name={`${name}.${subKey}`}
                metaKey={`${name}.${subKey}`}
                schema={subSchema}
                fieldMeta={fieldMeta}
                columns={columns}
              />
            )
          )}
        </div>
      </fieldset>
    );
  }

  if (inner instanceof z.ZodBoolean) {
    return (
      <div className={`flex items-start gap-2.5 pt-1 ${colClass}`}>
        {CheckboxComp ? (
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <CheckboxComp
                id={`field-${name}`}
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                className="mt-0.5"
              />
            )}
          />
        ) : (
          <input
            id={`field-${name}`}
            type="checkbox"
            {...register(name)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1E3A8A] focus:ring-[#1E3A8A]"
          />
        )}
        <div className="flex flex-col gap-0.5">
          {renderLabel(false)}
          {meta?.description && (
            <span className="text-[11px] text-slate-500">{meta.description}</span>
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
        {renderLabel(!optional)}
        {SelectComp ? (
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <SelectComp
                id={`field-${name}`}
                value={typeof field.value === 'string' ? field.value : ''}
                onValueChange={field.onChange}
                options={options}
                placeholder={meta?.placeholder ?? 'Select...'}
              />
            )}
          />
        ) : (
          <select
            id={`field-${name}`}
            {...register(name)}
            aria-invalid={Boolean(error)}
            className={DEFAULT_INPUT_CLASS}
          >
            {optional && <option value="">Select...</option>}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
        {meta?.description && (
          <span className="text-[11px] text-slate-500">{meta.description}</span>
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
    const fullClass = columns === 2 ? 'sm:col-span-2' : '';
    return (
      <div className={`flex flex-col gap-1.5 ${fullClass} ${colClass}`}>
        {renderLabel(!optional)}
        {TextareaComp ? (
          <TextareaComp
            id={`field-${name}`}
            rows={meta.rows ?? 3}
            placeholder={meta.placeholder}
            {...register(name)}
            aria-invalid={Boolean(error)}
          />
        ) : (
          <textarea
            id={`field-${name}`}
            rows={meta.rows ?? 3}
            placeholder={meta.placeholder}
            {...register(name)}
            aria-invalid={Boolean(error)}
            className={`${DEFAULT_INPUT_CLASS} h-auto py-2`}
          />
        )}
        {meta?.description && (
          <span className="text-[11px] text-slate-500">{meta.description}</span>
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
      {renderLabel(!optional)}
      {inputType === 'color' ? (
        <div className="flex items-center gap-2">
          <input
            id={`field-${name}`}
            type="color"
            {...register(name)}
            aria-invalid={Boolean(error)}
            className="h-9 w-14 cursor-pointer rounded-md border border-slate-200 bg-white p-1"
          />
          <span className="text-[11px] font-mono text-slate-500">Pick hex color</span>
        </div>
      ) : InputComp ? (
        <InputComp
          id={`field-${name}`}
          type={inputType}
          placeholder={meta?.placeholder}
          {...register(
            name,
            inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
          )}
          aria-invalid={Boolean(error)}
        />
      ) : (
        <input
          id={`field-${name}`}
          type={inputType}
          placeholder={meta?.placeholder}
          {...register(
            name,
            inner instanceof z.ZodNumber ? { valueAsNumber: true } : undefined
          )}
          aria-invalid={Boolean(error)}
          className={DEFAULT_INPUT_CLASS}
        />
      )}
      {meta?.description && (
        <span className="text-[11px] text-slate-500">{meta.description}</span>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
