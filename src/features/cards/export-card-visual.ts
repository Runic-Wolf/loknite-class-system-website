import { normalizeCardVisualRecipe } from '../../../shared/card-visual-recipe.js';
import { sceneMediaUrl } from './card-scene';
import type { CardRecord } from './types';

const assetLimit = 16 * 1024 * 1024;
const packageLimit = 128 * 1024 * 1024;
const maxSide = 4096;

const encodeJson = (value: unknown) => new TextEncoder().encode(JSON.stringify(value, null, 2) + '\n');

async function sha256(bytes: BufferSource) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, value => value.toString(16).padStart(2, '0')).join('');
}

async function readAsset(path: string, role: string) {
  if (!path.startsWith('media_vault/') || path.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('An artwork path is outside the media vault.');
  }
  const response = await fetch(sceneMediaUrl(path)!, { credentials: 'same-origin' });
  if (!response.ok) throw new Error(`Artwork unavailable: ${path.split('/').at(-1)}.`);
  const original = await response.blob();
  if (original.size > assetLimit) throw new Error('An artwork file is larger than 16 MiB.');
  const sourceBytes = await original.arrayBuffer();
  const bitmap = await createImageBitmap(original, { colorSpaceConversion: role === 'art' || role === 'poster' ? 'default' : 'none' });
  try {
    const { width, height } = bitmap;
    if (width > maxSide || height > maxSide) throw new Error('An artwork file exceeds the 4096 pixel export limit.');
    const isPng = new Uint8Array(sourceBytes, 0, Math.min(sourceBytes.byteLength, 8)).join() === '137,80,78,71,13,10,26,10';
    let bytes = sourceBytes;
    if (!isPng) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('The browser could not convert artwork to PNG.');
      context.drawImage(bitmap, 0, 0);
      const png = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed.')), 'image/png');
      });
      bytes = await png.arrayBuffer();
    }
    if (bytes.byteLength > assetLimit) throw new Error('A converted PNG is larger than 16 MiB.');
    return { bytes, width, height, sha256: await sha256(bytes), sourceSha256: await sha256(sourceBytes) };
  } finally {
    bitmap.close();
  }
}

export async function buildCardVisualPackage(record: CardRecord, frameId: string, publishedRevision?: number) {
  const { item } = record;
  const { assets, ...recipe } = normalizeCardVisualRecipe(item, { frameId, visualRevision: 1 });
  if (!recipe.posterAssetId) throw new Error('Save a poster for this composition before exporting.');

  const files: Record<string, Uint8Array<ArrayBuffer>> = {};
  const manifest = [];
  let total = 0;
  for (const asset of assets) {
    const { bytes, ...info } = await readAsset(asset.sourcePath, asset.role);
    total += bytes.byteLength;
    if (total > packageLimit) throw new Error('The visual package exceeds 128 MiB.');
    const path = `assets/${asset.id}.png`;
    files[path] = new Uint8Array(bytes);
    manifest.push({
      id: asset.id, role: asset.role, path, format: 'png',
      colorSpace: asset.role === 'art' || asset.role === 'poster' ? 'srgb' : 'linear', ...info,
    });
  }
  const assetManifest = { manifestVersion: 1, assets: manifest };
  const { visualRevision: _fixtureRevision, ...visual } = recipe;
  const published = publishedRevision === undefined ? {} : { visualRevision: publishedRevision };
  const revisionKey = await sha256(encodeJson({ visual, assetManifest, savedVersion: record.version, ...published }));
  files['recipe.json'] = encodeJson({ ...visual, ...published, revisionKey, sourceRecordVersion: record.version });
  files['assets.json'] = encodeJson(assetManifest);

  const { zipSync } = await import('fflate');
  return {
    blob: new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }),
    filename: `${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}-${revisionKey.slice(0, 12)}.zip`,
  };
}

export async function downloadVisualPackage(record: CardRecord, frameId: string, publishedRevision?: number) {
  const { blob, filename } = await buildCardVisualPackage(record, frameId, publishedRevision);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
