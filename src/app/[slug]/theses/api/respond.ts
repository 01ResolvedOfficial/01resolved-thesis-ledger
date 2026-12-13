import { UpstreamError } from '@/adapters/http';
import { PublishError } from '@/lib/errors';
import { RateLimitError } from '@/lib/rate-limit';

/** Published theses are permanent: there is no edit or delete route. */
export const refuseChange = (allow: string) => () =>
  Response.json({ error: 'published theses cannot be edited or deleted' }, { status: 405, headers: { allow } });

export function errorResponse(err: unknown): Response {
  if (err instanceof PublishError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof RateLimitError) {
    return Response.json(
      { error: err.message },
      { status: 429, headers: { 'retry-after': String(err.retryAfterSeconds) } }
    );
  }
  if (err instanceof UpstreamError) return Response.json({ error: err.message }, { status: 503 });
  console.error(err);
  return Response.json({ error: 'something went wrong' }, { status: 500 });
}
