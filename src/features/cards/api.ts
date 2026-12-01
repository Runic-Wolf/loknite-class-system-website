import { apiRequest, catalogPath, recordPath } from '../../app/api';
import { galleryTypeOptions } from './filters';
import type { CardCategory, CardList, CardRecord, CardRow, CardWrite, CardWriteResult, GalleryGroup, GalleryGroupList, GalleryGroupRenameResult } from './types';

export function getCardList(params: URLSearchParams, signal?: AbortSignal): Promise<CardList> {
  return apiRequest<CardList>(catalogPath('cards', {
    q: params.get('q') ?? undefined,
    category: params.get('category') ?? undefined,
    origin: params.get('origin') ?? undefined,
    type: params.getAll('type').filter(type => galleryTypeOptions.some(option => option === type)),
    excludeType: ['Class Mechanic'],
    cost: params.getAll('cost'),
    element: params.getAll('element'),
    status: params.get('status') ?? undefined,
    owner: params.get('owner') ?? undefined,
    tag: params.getAll('tag'),
    tier: params.getAll('tier'),
    family: params.get('family') ?? undefined,
    classId: params.getAll('classId'),
    compareClass: params.getAll('compareClass'),
    group: params.get('group') ?? undefined,
    after: params.get('after') ?? undefined,
    limit: 24,
  }), { signal });
}

export function getCard(id: string, signal?: AbortSignal): Promise<CardRecord> {
  return apiRequest<CardRecord>(recordPath('cards', id), { signal });
}

type VisualIssue = { code: 'scene-incomplete' | 'poster-required' | 'art-required' | 'recipe-invalid' }
  | { code: 'media-missing'; labels: string[]; locked: boolean };
type VisualHistory = {
  activeRevision: number | null;
  activeMatchesGameplay: boolean;
  draftIssues: VisualIssue[];
  activeIssues: VisualIssue[];
  items: { revision: number; frameId: string; restoredFrom: number | null; createdAt: string; actor: string }[];
  next: number | null;
};

const visualHistoryPath = (id: string) => `${recordPath('cards', id)}/visual-revisions`;

export function getVisualHistory(id: string, before: number | null, signal?: AbortSignal) {
  return apiRequest<VisualHistory>(visualHistoryPath(id) + (before === null ? '' : `?before=${before}`), { signal });
}

export function getPublishedVisual(id: string) {
  return apiRequest<{ record: CardRecord; frameId: string; revision: number }>(visualHistoryPath(id) + '/active');
}

export function publishCardVisual(record: CardRecord, expectedActiveRevision: number | null, restoreRevision?: number) {
  return apiRequest<{ revision: number; unchanged?: boolean }>(visualHistoryPath(record.item.id), {
    method: 'POST', body: { expectedActiveRevision, restoreRevision }, version: record.version,
  });
}

export function getGalleryGroups(category: Exclude<CardCategory, 'class'>, signal?: AbortSignal): Promise<GalleryGroupList> {
  return apiRequest<GalleryGroupList>(`/gallery-groups?category=${encodeURIComponent(category)}`, { signal });
}

export function renameGalleryGroup(category: Exclude<CardCategory, 'class'>, group: GalleryGroup, name: string): Promise<GalleryGroupRenameResult> {
  return apiRequest<GalleryGroupRenameResult>(`/gallery-groups/${encodeURIComponent(category)}/${group.slot}`, {
    method: 'PATCH', body: { name }, version: group.version,
  });
}

export function createCard(input: CardWrite, idempotencyKey: string): Promise<CardWriteResult> {
  return apiRequest<CardWriteResult>('/catalog/cards', { method: 'POST', body: input, idempotencyKey });
}

export function updateCard(id: string, version: string, input: CardWrite): Promise<CardWriteResult> {
  return apiRequest<CardWriteResult>(recordPath('cards', id), { method: 'PATCH', body: input, version });
}

export function setCardConfirmation(id: string, version: string, action: 'confirm' | 'unconfirm'): Promise<CardWriteResult> {
  return apiRequest<CardWriteResult>(`${recordPath('cards', id)}/${action}`, { method: 'POST', body: {}, version });
}

export function moveCard(id: string, version: string, destinationClassId: string, idempotencyKey: string): Promise<CardWriteResult> {
  return apiRequest<CardWriteResult>(`${recordPath('cards', id)}/move`, { method: 'POST', body: { destinationClassId }, version, idempotencyKey });
}

export function deleteCard(id: string, version: string): Promise<{ id: string; revision: number; deleted: true }> {
  return apiRequest(recordPath('cards', id), { method: 'DELETE', body: {}, version });
}

export type { CardRow };
