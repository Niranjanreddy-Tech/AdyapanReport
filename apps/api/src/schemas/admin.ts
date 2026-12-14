import { z } from 'zod';
import { uuid } from './common.js';

export const questionTypeEnum = z.enum([
  'short_text',
  'long_text',
  'integer',
  'decimal',
  'currency',
  'date',
  'dropdown',
  'yes_no',
  'multi_select',
]);

export const validationConfigSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  maxLength: z.number().int().positive().optional(),
  requireExplanationOnZero: z.boolean().optional(),
  requireExplanationField: z.string().optional(),
});

export const questionInput = z.object({
  field_key: z.string().min(1).regex(/^[a-z0-9_]+$/, 'lowercase snake_case only'),
  label: z.string().min(1),
  question_type: questionTypeEnum,
  validation_config: validationConfigSchema.optional().default({}),
  options: z.array(z.string()).optional().default([]),
  is_required: z.boolean().optional().default(false),
  display_order: z.number().int().min(0).optional().default(0),
  is_active: z.boolean().optional().default(true),
});

export const createTemplateBody = z.object({
  teamId: uuid,
  reportType: z.enum(['morning', 'eod']),
  title: z.string().min(1),
  description: z.string().optional(),
  questions: z.array(questionInput).min(1),
});

export const updateTemplateBody = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  is_active: z.boolean().optional(),
  questions: z.array(questionInput).optional(),
});

export const templateIdParam = z.object({ templateId: uuid });

export const createTeamBody = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'lowercase kebab-case only'),
});

export const updateTeamBody = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});

export const teamIdParam = z.object({ teamId: uuid });

export const deleteTeamQuery = z.object({
  permanent: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});

export type CreateTemplateBody = z.infer<typeof createTemplateBody>;
export type UpdateTemplateBody = z.infer<typeof updateTemplateBody>;
export type QuestionInput = z.infer<typeof questionInput>;
