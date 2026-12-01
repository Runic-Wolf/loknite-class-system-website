import { z } from 'zod';

export const cardTypes = ['Attack', 'Skill', 'Power', 'Other', 'Class Mechanic'] as const;
export const cardElements = ['Neutral', 'Fire', 'Earth', 'Water', 'Wind', 'Nature', 'Spiritual', 'Arcane', 'Profane', 'Holy'] as const;
export const cardCosts = ['0', '1', '2', '3', '4', '5', 'X'] as const;
export const workflowStatuses = [['draft', 'Draft'], ['review', 'In review'], ['completed', 'Completed'], ['audited', 'Audited']] as const;
export const categories = [
  ['class', 'Class'], ['enemy', 'Enemy'], ['neutral', 'Neutral'],
  ['equipment', 'Equipment'], ['species', 'Species'], ['status', 'Status'],
] as const;

export const cardEditorSchema = z.object({
  name: z.string().trim().min(1, 'Enter a card name.').max(160),
  type: z.enum(['', 'Attack', 'Skill', 'Power', 'Other', 'Class Mechanic']),
  element: z.enum(['', 'Neutral', 'Fire', 'Earth', 'Water', 'Wind', 'Nature', 'Spiritual', 'Arcane', 'Profane', 'Holy']),
  cost: z.enum(['', '0', '1', '2', '3', '4', '5', 'X']),
  workflowStatus: z.enum(['draft', 'review', 'completed', 'audited']),
  ruleText: z.string().max(12000),
  flavourText: z.string().max(12000),
  artPath: z.string().max(1024),
  goldMaskPath: z.string().max(1024),
  prismMaskPath: z.string().max(1024),
  sceneBackPath: z.string().trim().max(1024),
  sceneMidPath: z.string().trim().max(1024),
  sceneFrontPath: z.string().trim().max(1024),
  sceneSmokePath: z.string().trim().max(1024),
  visualProfile: z.enum(['framed', 'full-art-v1']),
  tags: z.array(z.string().max(80)).max(40),
  category: z.enum(['class', 'enemy', 'neutral', 'equipment', 'species', 'status']),
  ownerId: z.string(),
  nameFontSize: z.number().int().min(8).max(32),
  typeFontSize: z.number().int().min(4).max(24),
  elementFontSize: z.number().int().min(4).max(24),
  ruleFontSize: z.number().int().min(4).max(32),
  flavourFontSize: z.number().int().min(4).max(32),
  ruleTextOffsetY: z.number().int().min(-50).max(50),
  flavourTextOffsetY: z.number().int().min(-50).max(50),
  artZoomPercent: z.number().int().min(50).max(200),
  artFlipX: z.boolean(),
  artOffsetXPercent: z.number().int().min(-50).max(50),
  artOffsetYPercent: z.number().int().min(-50).max(50),
}).superRefine((values, context) => {
  if (new Set(values.tags).size !== values.tags.length) context.addIssue({ code: 'custom', path: ['tags'], message: 'Tags must be unique.' });
});

export type FormValues = z.infer<typeof cardEditorSchema>;
