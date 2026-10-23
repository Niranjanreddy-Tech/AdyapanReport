import type { Request, Response } from 'express';
import {
  createTemplate,
  getTemplateById,
  updateTemplate,
} from '../services/templateService.js';
import { recordAudit } from '../services/auditService.js';

export async function getTemplate(req: Request, res: Response) {
  const { templateId } = req.params as { templateId: string };
  const template = await getTemplateById(templateId);
  res.json({ template });
}

export async function postTemplate(req: Request, res: Response) {
  const template = await createTemplate(req.body, req.principal!.userId);
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'template.create',
    resourceType: 'template',
    resourceId: template.id,
    metadata: { teamId: template.team_id, reportType: template.report_type },
  });
  res.status(201).json({ template });
}

export async function patchTemplate(req: Request, res: Response) {
  const { templateId } = req.params as { templateId: string };
  const template = await updateTemplate(templateId, req.body);
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'template.update',
    resourceType: 'template',
    resourceId: templateId,
  });
  res.json({ template });
}
