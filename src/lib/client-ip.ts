// Visitor address extraction for the Amplify/CloudFront deployment path.

import { BlockList, isIP } from 'node:net';

/** Cloudflare's published ranges (https://www.cloudflare.com/ips-v4 and /ips-v6), fetched 2026-11-09. */
const CLOUDFLARE_RANGES = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

const cloudflare = new BlockList();
for (const range of CLOUDFLARE_RANGES) {
  const slash = range.indexOf('/');
  const network = range.slice(0, slash);
  cloudflare.addSubnet(network, Number(range.slice(slash + 1)), isIP(network) === 6 ? 'ipv6' : 'ipv4');
}

const isCloudflare = (ip: string) => cloudflare.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4');

/**
 * The address that connected to Amplify's CloudFront, or null.
 * CloudFront sets `cloudfront-viewer-address` itself. In the XFF fallback the peer is second
 * from the right: CloudFront appends its peer, then the hop into Amplify appends the CloudFront edge.
 */
function cloudFrontPeer(headers: Headers): string | null {
  const viewer = headers.get('cloudfront-viewer-address')?.trim() ?? '';
  const address = viewer.slice(0, viewer.lastIndexOf(':')).replace(/^\[(.*)\]$/, '$1');
  if (isIP(address)) return address;

  const hops = (headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((hop) => hop.trim())
    .filter(Boolean);
  const hop = hops.length > 1 ? hops[hops.length - 2] : hops[0];
  return hop && isIP(hop) ? hop : null;
}

/**
 * The visitor address, preferring Cloudflare's overwrite of `cf-connecting-ip` only when the
 * CloudFront peer is really a Cloudflare edge. A forged header away from Cloudflare is ignored.
 */
export function clientIpFromHeaders(headers: Headers): string {
  const peer = cloudFrontPeer(headers);
  if (!peer || !isCloudflare(peer)) return peer ?? 'unknown';
  const visitor = headers.get('cf-connecting-ip')?.trim() ?? '';
  return isIP(visitor) ? visitor : 'unknown';
}
