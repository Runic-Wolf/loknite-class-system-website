import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createVaultTransferClient } from './vault-transfer-client.mjs';
import { transferMatchesVault } from '../shared/studio-transfer.js';

const [directory, target = 'http://127.0.0.1:8788', credentialFile] = process.argv.slice(2);
if (!directory) throw new Error('Uso: npm run import-vault -- /pasta/LCS_VAULT [URL]');
const transferClient = await createVaultTransferClient(target, credentialFile);
const request = async (path, options) => (await transferClient('api/v1/' + path, options)).json();
const root = resolve(directory);
const names = await readdir(root);
const folder = names.find(name => name.toLowerCase() === 'media_vault');
if (!folder) throw new Error('Diretório media_vault ausente.');
const [vault, cardvault] = await Promise.all(['vault', 'cardvault'].map(async name => JSON.parse(await readFile(join(root, name + '.json'), 'utf8'))));
if (vault.transactionId !== cardvault.transactionId || vault.revision !== cardvault.revision) throw new Error('Os JSONs não são da mesma revisão.');

const studioTransfer = names.includes('studio-history.json')
  ? JSON.parse(await readFile(join(root, 'studio-history.json'), 'utf8'))
  : undefined;
if (studioTransfer !== undefined && (!transferMatchesVault(studioTransfer, vault) || !studioTransfer.visualHistory)) {
  throw new Error('studio-history.json precisa pertencer � mesma revis�o do Vault.');
}

async function upload(path, parts = []) {
  let count = 0;
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const full = join(path, entry.name);
    const relative = [...parts, entry.name];
    if (entry.isDirectory()) count += await upload(full, relative);
    else if (entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name)) {
      const key = ['media_vault', ...relative].map(encodeURIComponent).join('/');
      await request('import/media/' + key, { method: 'PUT', body: await readFile(full) });
      count++;
    }
  }
  return count;
}

const files = await upload(join(root, folder));
const result = await request('import/workspace', {
  method: 'POST', body: JSON.stringify({ vault, cardvault, studioTransfer }), headers: { 'Content-Type': 'application/json' }
});
console.log(JSON.stringify({ ...result, mediaFiles: files }));
