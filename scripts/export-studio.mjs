import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { createVaultTransferClient } from './vault-transfer-client.mjs';
import { transferMatchesVault } from '../shared/studio-transfer.js';

const [directory, target = 'http://127.0.0.1:8788', credentialFile] = process.argv.slice(2);
if (!directory) throw new Error('Uso: npm run export-studio -- /nova/pasta/LCS_VAULT [URL]');
const request = await createVaultTransferClient(target, credentialFile);
const { vault, cardvault, media, ...studioTransfer } = await (await request('api/v1/exports/studio')).json();
if (!transferMatchesVault(studioTransfer, vault) || !transferMatchesVault(studioTransfer, cardvault) ||
    !studioTransfer.visualHistory || !Array.isArray(media)) {
  throw new Error('Transferência do Studio inválida.');
}

const root = resolve(directory);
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
  if (bytes.length !== asset.size || createHash('sha256').update(bytes).digest('hex') !== asset.sha256) {
    throw new Error('Os bytes de mídia não correspondem ao manifesto: ' + asset.path);
  }
  const destination = join(root, ...parts);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, bytes, { flag: 'wx' });
}
// Write metadata last so a partial media download cannot look like an import-ready workspace.
for (const [name, value] of Object.entries({ 'studio-history.json': studioTransfer, 'cardvault.json': cardvault, 'vault.json': vault })) {
  await writeFile(join(root, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify({ revision: vault.revision, mediaFiles: media.length, visualRevisions: studioTransfer.visualHistory.revisions.length }));
