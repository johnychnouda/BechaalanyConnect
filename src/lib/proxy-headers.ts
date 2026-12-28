import type { IncomingMessage } from 'http';

/**
 * For calls this server makes to Laravel on a visitor's behalf: without these headers
 * Laravel sees this server's IP for everyone, so all visitors share one rate limit.
 * Laravel believes them only with the shared secret (App\Support\ClientIp). The secret has
 * no NEXT_PUBLIC_ prefix on purpose: it must never reach the browser. Unset, nothing is sent.
 */
export const proxyHeaders = (request: IncomingMessage): Record<string, string> => {
    const secret = process.env.INTERNAL_PROXY_SECRET;
    if (!secret) return {};

    // Only what this deployment's own edge wrote. The leftmost x-forwarded-for hop is
    // whatever the client typed, and x-vercel-forwarded-for means nothing off Vercel. The
    // rightmost hop is the one added by the proxy directly in front of this server.
    const vercel = process.env.VERCEL ? request.headers['x-vercel-forwarded-for'] : undefined;
    const forwarded = vercel || request.headers['x-forwarded-for'];
    const list = Array.isArray(forwarded) ? forwarded.join(',') : forwarded;
    const hops = list?.split(',').map((hop) => hop.trim()).filter(Boolean) ?? [];
    const clientIp = (vercel ? hops[0] : hops[hops.length - 1]) || request.socket?.remoteAddress;

    return clientIp
        ? { 'X-Internal-Proxy-Secret': secret, 'X-Proxied-Client-Ip': clientIp }
        : {};
};
