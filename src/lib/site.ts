/** Same-site 01Resolved path, relative behind the site proxy unless an explicit web origin is configured. */
export function siteHref(path: `/${string}`): string {
  const origin = process.env.RESOLVED_WEB_ORIGIN?.replace(/\/+$/, '');
  return origin ? `${origin}${path}` : path;
}
