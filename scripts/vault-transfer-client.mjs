import { readFile } from 'node:fs/promises';

export async function createVaultTransferClient(target, credentialFile) {
  const base = new URL(target);
  const local = base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname);
  const token = process.env.LCS_ACCESS_TOKEN;
  if (!local && (base.protocol !== 'https:' || (!token && !credentialFile))) {
    throw new Error('Para transferir remotamente, use HTTPS e informe o arquivo da chave administrativa ou LCS_ACCESS_TOKEN.');
  }
  const headers = { 'X-LCS-Client': 'vault-transfer', 'User-Agent': 'Loknite-Vault-Transfer/1.0' };
  if (!local && credentialFile) {
    const { email, key } = JSON.parse(await readFile(credentialFile, 'utf8'));
    const login = await fetch(new URL('/auth/login', base), {
      method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: base.origin, 'User-Agent': headers['User-Agent'] },
      body: new URLSearchParams({ email, key })
    });
    const cookie = login.headers.getSetCookie().find(value => value.startsWith('__Host-lcs-session='));
    if (login.status !== 303 || !cookie) throw new Error('A chave administrativa foi recusada (' + login.status + ').');
    headers.Cookie = cookie.split(';')[0];
  } else if (!local) {
    headers['Cf-Access-Token'] = token;
  }

  return async function request(path, options = {}) {
    const response = await fetch(new URL('/' + path, base), {
      ...options,
      redirect: 'manual',
      headers: { ...headers, ...options.headers },
    });
    if (!response.ok) throw new Error(path + ' (' + response.status + '): ' + (await response.text()).slice(0, 300));
    return response;
  };
}
