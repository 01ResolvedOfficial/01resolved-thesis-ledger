// Standalone deployments cannot browser-fetch the main app's cross-origin snapshot image. Keep the
// image same-origin here and relay the public snapshot bytes server-side; behind the 01resolved.com
// proxy the main app answers this path directly before it reaches this app.

const CONTENT_HEADERS = ['content-type', 'cache-control', 'etag'] as const;

export async function GET(req: Request) {
  const origin = (process.env.RESOLVED_WEB_ORIGIN ?? 'https://01resolved.com').replace(/\/+$/, '');
  const upstream = new URL('/api/share/snapshot', origin);
  upstream.search = new URL(req.url).search;
  const res = await fetch(upstream.href, { cache: 'no-store' });
  const headers = new Headers();
  for (const name of CONTENT_HEADERS) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
