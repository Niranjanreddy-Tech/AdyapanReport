import { query } from '../lib/db.js';
import { badRequest, notFound, serverError } from '../lib/errors.js';
import type {
  ReportQuestion,
  ReportTemplate,
  ReportType,
  TemplateWithQuestions,
} from '../types/domain.js';
import type { CreateTemplateBody, QuestionInput, UpdateTemplateBody } from '../schemas/admin.js';

async function activeQuestions(templateId: string): Promise<ReportQuestion[]> {
  try {
    return await query<ReportQuestion>(
      'select * from report_questions where template_id = $1 and is_active = true order by display_order',
      [templateId],
    );
  } catch {
    throw serverError('Failed to load questions');
  }
}

export async function getActiveTemplate(
  teamId: string,
  reportType: ReportType,
): Promise<TemplateWithQuestions | null> {
  let rows: ReportTemplate[];
  try {
    rows = await query<ReportTemplate>(
      'select * from report_templates where team_id = $1 and report_type = $2 and is_active = true limit 1',
      [teamId, reportType],
    );
  } catch {
    throw serverError('Failed to load template');
  }
  if (!rows[0]) return null;
  return { ...rows[0], questions: await activeQuestions(rows[0].id) };
}

export async function getTemplatesForTeam(teamId: string): Promise<TemplateWithQuestions[]> {
  let rows: ReportTemplate[];
  try {
    rows = await query<ReportTemplate>(
      'select * from report_templates where team_id = $1 and is_active = true order by report_type',
      [teamId],
    );
  } catch {
    throw serverError('Failed to load templates');
  }
  return Promise.all(rows.map(async (t) => ({ ...t, questions: await activeQuestions(t.id) })));
}

export async function getTemplateById(id: string): Promise<TemplateWithQuestions> {
  const rows = await query<ReportTemplate>('select * from report_templates where id = $1 limit 1', [id]);
  if (!rows[0]) throw notFound('Template not found');
  // include inactive questions for admin editing
  const questions = await query<ReportQuestion>(
    'select * from report_questions where template_id = $1 order by display_order',
    [id],
  );
  return { ...rows[0], questions };
}

async function insertQuestions(templateId: string, questions: QuestionInput[]): Promise<void> {
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    try {
      // eslint-disable-next-line no-await-in-loop
      await query(
        `insert into report_questions
           (template_id, field_key, label, question_type, validation_config, options, is_required, display_order, is_active)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          templateId,
          q.field_key,
          q.label,
          q.question_type,
          JSON.stringify(q.validation_config ?? {}),
          JSON.stringify(q.options ?? []),
          q.is_required ?? false,
          q.display_order ?? i,
          q.is_active ?? true,
        ],
      );
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        throw badRequest('Duplicate field_key within template');
      }
      throw serverError('Failed to create questions');
    }
  }
}

export async function createTemplate(
  input: CreateTemplateBody,
  createdBy: string,
): Promise<TemplateWithQuestions> {
  const existing = await query<{ version: number }>(
    'select version from report_templates where team_id = $1 and report_type = $2 and is_active = true limit 1',
    [input.teamId, input.reportType],
  );

  if (existing[0]) {
    await query(
      'update report_templates set is_active = false where team_id = $1 and report_type = $2 and is_active = true',
      [input.teamId, input.reportType],
    );
  }
  const version = existing[0] ? existing[0].version + 1 : 1;

  const created = await query<ReportTemplate>(
    `insert into report_templates (team_id, report_type, title, description, version, is_active, created_by)
     values ($1,$2,$3,$4,$5,true,$6) returning *`,
    [input.teamId, input.reportType, input.title, input.description ?? null, version, createdBy],
  );
  if (!created[0]) throw serverError('Failed to create template');

  await insertQuestions(created[0].id, input.questions);
  return getTemplateById(created[0].id);
}

export async function updateTemplate(
  templateId: string,
  patch: UpdateTemplateBody,
): Promise<TemplateWithQuestions> {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.title !== undefined) {
    params.push(patch.title);
    sets.push(`title = $${params.length}`);
  }
  if (patch.description !== undefined) {
    params.push(patch.description);
    sets.push(`description = $${params.length}`);
  }
  if (patch.is_active !== undefined) {
    params.push(patch.is_active);
    sets.push(`is_active = $${params.length}`);
  }
  if (sets.length > 0) {
    params.push(templateId);
    await query(`update report_templates set ${sets.join(', ')} where id = $${params.length}`, params);
  }

  if (patch.questions) {
    await query('delete from report_questions where template_id = $1', [templateId]);
    await insertQuestions(templateId, patch.questions);
  }

  return getTemplateById(templateId);
}
