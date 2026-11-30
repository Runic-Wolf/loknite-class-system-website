import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { createVaultTransferClient } from './vault-transfer-client.mjs';
import { transferMatchesVault } from '../shared/studio-transfer.js';

const args = process.argv.slice(2);
const unity = args.includes('--unity-media');
const [directory, target = 'http://127.0.0.1:8788', credentialFile] = args.filter(arg => arg !== '--unity-media');
if (!directory) throw new Error('Uso: npm run export-studio -- [--unity-media] /nova/pasta/LCS_VAULT [URL]');
const request = await createVaultTransferClient(target, credentialFile);
const { vault, cardvault, media, ...studioTransfer } = await (await request('api/v1/exports/studio')).json();
if (!transferMatchesVault(studioTransfer, vault) || !transferMatchesVault(studioTransfer, cardvault) ||
    !studioTransfer.visualHistory || !Array.isArray(media)) {
  throw new Error('Transferência do Studio inválida.');
}

const root = resolve(directory);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const downloaded = new Map();
let generatedUnityMedia = 0;
await mkdir(root);
await mkdir(join(root, 'media_vault'));
for (const asset of media) {
  const parts = asset.path?.split('/') ?? [];
  if (parts.length < 2 || parts[0] !== 'media_vault' ||
      parts.some(part => !part || /[\\:<>"|?*\x00-\x1f]/.test(part) || /[. ]$/.test(part) ||
        /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)) ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0 || !/^[a-f0-9]{64}$/.test(asset.sha256)) {
    throw new Error('Caminho ou metadados de mídia inválidos.');
  }
  const response = await request('media/' + parts.map(encodeURIComponent).join('/'));
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== asset.size || hash(bytes) !== asset.sha256) {
    throw new Error('Os bytes de mídia não correspondem ao manifesto: ' + asset.path);
  }
  const destination = join(root, ...parts);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes, { flag: 'wx' });
  downloaded.set(asset.path, destination);
}

if (unity) {
  const sources = new Set(cardvault.cards.filter(card => card.status === 'CONFIRMADO').map(card => card.artPath));
  for (const palette of Object.values(vault.preferences?.officialC1Palette ?? {})) {
    sources.add(palette?.bgPath);
    sources.add(palette?.iconPath);
  }
  const entries = new Map((vault.preferences?.unityMedia ?? []).map(entry => [entry.sourcePath, entry]));
  const directoryName = 'media_vault/unity-studio';
  const written = new Set();
  for (const sourcePath of sources) {
    if (!sourcePath || !/\.webp$/i.test(sourcePath) || entries.has(sourcePath)) continue;
    const source = downloaded.get(sourcePath);
    if (!source) throw new Error('WebP do catálogo ausente no manifesto: ' + sourcePath);
    const original = await readFile(source);
    const sourceSha256 = hash(original);
    const png = await sharp(original).png().toBuffer();
    if (png.length > 25 * 1024 * 1024) throw new Error('PNG derivado excede o limite de 25 MiB da Unity: ' + sourcePath);
    const pngSha256 = hash(png);
    const pngPath = directoryName + '/' + pngSha256 + '.png';
    if (!written.has(pngPath)) {
      await mkdir(join(root, directoryName), { recursive: true });
      await writeFile(join(root, pngPath), png, { flag: 'wx' });
      written.add(pngPath);
      generatedUnityMedia++;
    }
    entries.set(sourcePath, { sourcePath, sourceSha256, pngPath, pngSha256 });
  }
  vault.preferences ??= {};
  vault.preferences.unityMedia = [...entries.values()];
}
// Write metadata last so a partial media download cannot look like an import-ready workspace.
for (const [name, value] of Object.entries({ 'studio-history.json': studioTransfer, 'cardvault.json': cardvault, 'vault.json': vault })) {
  await writeFile(join(root, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ revision: vault.revision, mediaFiles: media.length, visualRevisions: studioTransfer.visualHistory.revisions.length,
  ...(unity ? { generatedUnityMedia } : {}) }));
