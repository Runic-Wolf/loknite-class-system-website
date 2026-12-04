import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { authenticateTeam, teamAuthRoute } from './team-login.js';

const secret = Buffer.alloc(32, 7).toString('base64url');
const email = 'artist@example.test';
const apiKey = Buffer.alloc(32, 9).toString('base64url');
const digest = createHash('sha256').update(apiKey, 'utf8').digest('hex');

function makeLimiter(results = [true, true]) {
  const calls = [];
  const outcomes = [...results];
  return {
    calls,
    limit: vi.fn(async ({ key }) => {
      calls.push(key);
      return { success: outcomes.shift() ?? true };
    }),
  };
}

function makeEnv(limiter = makeLimiter()) {
  return {
    limiter,
    env: {
      LCS_SESSION_KEY: secret,
      LCS_TEAM_KEYS: JSON.stringify({ [email]: { digest, admin: true } }),
      LCS_LOGIN_LIMITER: limiter,
    },
  };
}

function loginRequest({ address = '192.0.2.40', origin = 'https://loknite.example', userEmail = email, key = apiKey } = {}) {
  return new Request('https://loknite.example/auth/login', {
    method: 'POST',
    headers: {
      Origin: origin,
      'Content-Type': 'application/x-www-form-urlencoded',
      'CF-Connecting-IP': address,
    },
    body: new URLSearchParams({ email: userEmail, key }),
  });
}

afterEach(() => vi.restoreAllMocks());

describe('team login protection', () => {
  it('requires both independent IP and account buckets and issues the team session', async () => {
    const { env, limiter } = makeEnv();
    const response = await teamAuthRoute(loginRequest(), env, null);
    const cookie = response.headers.get('Set-Cookie');
    const identity = await authenticateTeam(new Request('https://loknite.example/', { headers: { Cookie: cookie?.split(';', 1)[0] ?? '' } }), env);

    expect(response.status).toBe(303);
    expect(cookie).toContain('__Host-lcs-session=');
    expect(cookie).toContain('Secure; HttpOnly; SameSite=Lax');
    expect(limiter.calls).toHaveLength(2);
    expect(limiter.calls[0]).not.toBe(limiter.calls[1]);
    expect(limiter.calls.every(key => /^[a-f0-9]{64}$/.test(key))).toBe(true);
    expect(limiter.calls.join(' ')).not.toContain(email);
    expect(limiter.calls.join(' ')).not.toContain('192.0.2.40');
    expect(identity).toMatchObject({ email, admin: true, local: false, provider: 'team' });
  });

  it('returns a retryable 429 when either account or IP bucket is over limit', async () => {
    const { env, limiter } = makeEnv(makeLimiter([true, false]));
    const response = await teamAuthRoute(loginRequest(), env, null);

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(limiter.calls).toHaveLength(2);
  });

  it('also blocks when the IP bucket alone is over limit', async () => {
    const { env, limiter } = makeEnv(makeLimiter([false, true]));
    const response = await teamAuthRoute(loginRequest(), env, null);

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(limiter.calls).toHaveLength(2);
  });

  it('clears a team cookie before redirecting to Cloudflare Access logout', async () => {
    const request = new Request('https://loknite.example/auth/logout?provider=access', {
      method: 'POST', headers: { Origin: 'https://loknite.example' },
    });
    const response = await teamAuthRoute(request, {}, null);

    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/cdn-cgi/access/logout');
    expect(response.headers.get('Set-Cookie')).toContain('__Host-lcs-session=; Max-Age=0');
  });

  it('rejects a bad Origin before consuming rate-limit buckets', async () => {
    const { env, limiter } = makeEnv();
    const response = await teamAuthRoute(loginRequest({ origin: 'https://attacker.example' }), env, null);

    expect(response.status).toBe(403);
    expect(limiter.calls).toHaveLength(0);
  });

  it('fails closed when the Cloudflare client address is missing', async () => {
    const { env, limiter } = makeEnv();
    const request = new Request('https://loknite.example/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://loknite.example', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email, key: apiKey }),
    });
    const response = await teamAuthRoute(request, env, null);

    expect(response.status).toBe(503);
    expect(limiter.calls).toHaveLength(0);
  });

  it('fails closed when the rate-limit binding is missing or unavailable', async () => {
    const unavailable = makeEnv();
    delete unavailable.env.LCS_LOGIN_LIMITER;
    const missingResponse = await teamAuthRoute(loginRequest(), unavailable.env, null);
    const failing = makeEnv({ limit: vi.fn(async () => { throw new Error('unavailable'); }) });
    const failingResponse = await teamAuthRoute(loginRequest(), failing.env, null);

    expect(missingResponse.status).toBe(503);
    expect(failingResponse.status).toBe(503);
  });
});
