import { db } from '@/lib/db';
import { PublishError } from '@/lib/errors';
import { rateLimit, rateSubject, readLimitedJson } from '@/lib/rate-limit';
import { resolvedApi } from '@/lib/services';
import { errorResponse, refuseChange } from '../respond';

async function postAuth(req: Request, path: string): Promise<Response> {
  try {
    await rateLimit(db(), rateSubject(req), 'signin');
    const body: unknown = await readLimitedJson(req, 8 * 1024);
    if (typeof body !== 'object' || body === null) throw new PublishError(400, 'request body is not valid JSON');
    const email = (body as { email?: unknown }).email;
    const password = (body as { password?: unknown }).password;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      throw new PublishError(400, 'email and password are required');
    }
    const { base, key } = resolvedApi();
    const upstream = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json', 'x-api-key': key },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(10_000),
    });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json' },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export function POST(req: Request): Promise<Response> {
  return postAuth(req, '/auth/user/signin');
}

const refuse = refuseChange('POST');
export const GET = refuse;
export const PUT = refuse;
export const PATCH = refuse;
export const DELETE = refuse;
