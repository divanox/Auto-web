import { z } from 'zod';

export type FieldWidgetType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'url'
  | 'password'
  | 'color'
  | 'number'
  | 'select'
  | 'checkbox';

export interface FieldMeta {
  label?: string;
  placeholder?: string;
  description?: string;
  widget?: FieldWidgetType;
  rows?: number;
  options?: Array<{ value: string; label: string }>;
  hidden?: boolean;
  colSpan?: 1 | 2;
}

export type FieldMetaMap = Record<string, FieldMeta>;

export function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function unwrapSchema(schema: z.ZodTypeAny): {
  inner: z.ZodTypeAny;
  optional: boolean;
  defaultValue: unknown;
} {
  let current: z.ZodTypeAny = schema;
  let optional = false;
  let defaultValue: unknown = undefined;

  while (true) {
    if (current instanceof z.ZodOptional) {
      optional = true;
      current = current._def.innerType;
    } else if (current instanceof z.ZodNullable) {
      optional = true;
      current = current._def.innerType;
    } else if (current instanceof z.ZodDefault) {
      optional = true;
      defaultValue = current._def.defaultValue();
      current = current._def.innerType;
    } else if (current instanceof z.ZodEffects) {
      current = current._def.schema;
    } else {
      break;
    }
  }

  return { inner: current, optional, defaultValue };
}

export function generateDefaultValues(schema: z.ZodTypeAny): Record<string, unknown> {
  const { inner } = unwrapSchema(schema);
  if (!(inner instanceof z.ZodObject)) {
    return {};
  }

  const shape = inner.shape as Record<string, z.ZodTypeAny>;
  const defaults: Record<string, unknown> = {};

  for (const [key, fieldSchema] of Object.entries(shape)) {
    const info = unwrapSchema(fieldSchema);
    if (info.defaultValue !== undefined) {
      defaults[key] = info.defaultValue;
    } else if (info.inner instanceof z.ZodString) {
      defaults[key] = '';
    } else if (info.inner instanceof z.ZodNumber) {
      defaults[key] = info.optional ? undefined : 0;
    } else if (info.inner instanceof z.ZodBoolean) {
      defaults[key] = false;
    } else if (info.inner instanceof z.ZodEnum) {
      defaults[key] = info.optional ? '' : (info.inner.options[0] ?? '');
    } else if (info.inner instanceof z.ZodArray) {
      defaults[key] = [];
    } else if (info.inner instanceof z.ZodObject) {
      defaults[key] = generateDefaultValues(info.inner);
    } else {
      defaults[key] = '';
    }
  }

  return defaults;
}

export interface JsonFieldSpec {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'url' | 'email' | 'number' | 'boolean' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  defaultValue?: string | number | boolean;
}

/**
 * Pure runtime bridge converting Auto-web JSON collection field specs
 * into a live ZodObject + FieldMetaMap for DynamicForm and server validation.
 */
export function buildZodFromFieldSpecs(fields: JsonFieldSpec[]): {
  schema: z.ZodObject<Record<string, z.ZodTypeAny>>;
  fieldMeta: FieldMetaMap;
} {
  const shape: Record<string, z.ZodTypeAny> = {};
  const fieldMeta: FieldMetaMap = {};

  for (const field of fields) {
    let validator: z.ZodTypeAny;
    switch (field.type) {
      case 'email':
        validator = field.required
          ? z.string().trim().email(`${field.label} must be a valid email`)
          : z.string().trim().email(`${field.label} must be a valid email`).or(z.literal('')).optional();
        break;
      case 'url':
        validator = field.required
          ? z.string().trim().min(1, `${field.label} is required`)
          : z.string().trim().optional();
        break;
      case 'number':
        validator = field.required
          ? z.coerce.number({ invalid_type_error: `${field.label} must be a number` })
          : z.coerce.number().optional();
        break;
      case 'boolean':
        validator = z.boolean().default(Boolean(field.defaultValue));
        break;
      case 'select': {
        const opts = field.options && field.options.length > 0 ? field.options : ['default'];
        const enumSchema = z.enum(opts as [string, ...string[]]);
        validator = field.required ? enumSchema : enumSchema.optional();
        break;
      }
      case 'textarea':
      case 'text':
      default:
        validator = field.required
          ? z.string().trim().min(1, `${field.label} is required`)
          : z.string().trim().optional();
        break;
    }

    shape[field.name] = validator;
    fieldMeta[field.name] = {
      label: field.label,
      placeholder: field.placeholder,
      widget:
        field.type === 'boolean'
          ? 'checkbox'
          : field.type === 'textarea'
            ? 'textarea'
            : field.type,
      options: field.options?.map((opt) => ({ value: opt, label: opt })),
      colSpan: field.type === 'textarea' ? 2 : 1,
    };
  }

  return {
    schema: z.object(shape),
    fieldMeta,
  };
}
