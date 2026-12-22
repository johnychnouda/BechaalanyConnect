// pages/api/auth/[...nextauth].ts
import type { NextApiRequest, NextApiResponse } from "next";
import NextAuth, { type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";


// Extend NextAuth types
declare module "next-auth" {
    interface Session {
        laravelToken?: string;
        laravelUser?: Record<string, unknown>;
        // Slim identity only. Volatile fields (credits_balance, totals, business_*, user_types,
        // orders) live in AuthContext, fetched from /user/profile — never in the session cookie.
        user: {
            id?: string;
            email?: string;
            name?: string;
            role?: string;
            user_types_id?: number;
            verification_status?: 'unsubmitted' | 'pending' | 'approved' | 'rejected';
        };
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        laravelToken?: string;
        laravelUser?: Record<string, unknown>;
    }
}


/**
 * Logins are made from this server, so Laravel would see this server's IP for every
 * customer and they would all share one rate limit. These headers carry the real client IP;
 * Laravel believes it only with the shared secret (App\Support\ClientIp). The secret has
 * no NEXT_PUBLIC_ prefix on purpose: it must never reach the browser. Unset, nothing is sent.
 */
const proxyHeaders = (request: NextApiRequest): Record<string, string> => {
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

// Two-factor. The challenge (a short-lived opaque token from Laravel) and the "remember this
// browser" token live in httpOnly cookies on this domain, scoped to /api/auth: JavaScript on
// the page cannot read them and they never appear in a URL.
const CHALLENGE_COOKIE = 'bc.2fa-challenge';
const DEVICE_COOKIE = 'bc.2fa-device';
const CHALLENGE_MAX_AGE = 600;
const DEVICE_MAX_AGE = 30 * 24 * 60 * 60;

const appendCookie = (response: NextApiResponse, name: string, value: string, maxAge: number) => {
    const secure = (process.env.NEXTAUTH_URL || '').startsWith('https');
    const cookie = `${name}=${encodeURIComponent(value)}; Path=/api/auth; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
    const existing = response.getHeader('Set-Cookie');
    const list = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
    response.setHeader('Set-Cookie', [...list, cookie]);
};

const readCookie = (request: NextApiRequest, name: string): string | undefined => request.cookies?.[name];

type LaravelUser = {
    id: string | number;
    email: string;
    name?: string;
    username?: string;
    role?: string;
    user_types_id?: number;
    verification_status?: 'unsubmitted' | 'pending' | 'approved' | 'rejected';
};

const slimIdentity = (user: LaravelUser) => ({
    id: user.id.toString(),
    email: user.email,
    name: user.name || user.username,
    role: user.role,
    user_types_id: user.user_types_id,
    verification_status: user.verification_status,
});

const buildOptions = (request: NextApiRequest, response: NextApiResponse): NextAuthOptions => {
    // The Google sign-in is finished in the signIn callback, so it can redirect to the
    // two-factor page without a session. The jwt callback of the same request reads this.
    let googleResult: { token: string; user: LaravelUser } | null = null;

    return {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
        CredentialsProvider({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
                lang: { label: "Language", type: "text" }
            },
            async authorize(credentials, req) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error('Missing credentials');
                }

                try {
                    // Get language from credentials or fallback to Accept-Language header or default to 'en'
                    const requested = credentials.lang || req?.headers?.['accept-language']?.split(',')[0]?.split('-')[0];
                    // It becomes part of the URL of a request carrying the internal proxy secret.
                    const lang = requested === 'ar' ? 'ar' : 'en';
                    
                    // Use locale-aware login endpoint
                    const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/${lang}/login`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept-Language': lang,
                            ...proxyHeaders(request),
                        },
                        body: JSON.stringify({
                            email: credentials.email,
                            password: credentials.password,
                            lang: lang,
                            device_token: readCookie(request, DEVICE_COOKIE),
                        }),
                        // Password and proxy secret go to this URL and nowhere else.
                        redirect: 'error',
                    });

                    if (apiResponse.ok) {
                        const data = await apiResponse.json();

                        // The account has two-factor on: hold the challenge in a cookie and let
                        // the sign-in page send the customer to the code screen.
                        if (data?.two_factor_required && data?.challenge) {
                            appendCookie(response, CHALLENGE_COOKIE, data.challenge, CHALLENGE_MAX_AGE);
                            throw new Error('TwoFactorRequired');
                        }

                        const { token, user } = data;

                        if (!token || !user) {
                            throw new Error('Invalid response structure');
                        }

                        // Store ONLY identity + routing data in the JWT cookie. Volatile/large
                        // fields (credits_balance, total_purchases, received_amount, business_*,
                        // user_types object, orders) are fetched live from /user/profile in
                        // AuthContext — keeping them out of the cookie prevents it from growing
                        // past Vercel's header limit (494 REQUEST_HEADER_TOO_LARGE).
                        const identityData = {
                            id: user.id.toString(),
                            email: user.email,
                            name: user.name || user.username,
                            role: user.role,
                            user_types_id: user.user_types_id,
                            verification_status: user.verification_status,
                        };

                        return {
                            ...identityData,
                            laravelToken: token,
                            laravelUser: identityData,
                        };
                    } else {
                        // Try to extract error message from Laravel
                        const errorData = await apiResponse.json().catch(() => ({}));
                        const message = errorData?.message || 'Login failed. Please try again.';
                        throw new Error(message);
                    }
                } catch (error) {
                    // Always throw to propagate error to NextAuth
                    if (error instanceof Error) {
                        throw new Error(error.message || 'Login failed. Please try again.');
                    } else {
                        throw new Error('Login failed. Please try again.');
                    }
                }
            }
        }),
        CredentialsProvider({
            id: 'two-factor',
            name: 'two-factor',
            credentials: {
                code: { label: 'Code', type: 'text' },
                remember: { label: 'Remember', type: 'text' },
                lang: { label: 'Language', type: 'text' },
            },
            async authorize(credentials) {
                const challenge = readCookie(request, CHALLENGE_COOKIE);
                if (!challenge) throw new Error('TwoFactorExpired');
                if (!credentials?.code) throw new Error('TwoFactorInvalid');
                const lang = credentials.lang === 'ar' ? 'ar' : 'en';

                const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/${lang}/two-factor/challenge`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Accept-Language': lang,
                        ...proxyHeaders(request),
                    },
                    body: JSON.stringify({
                        challenge,
                        code: credentials.code,
                        remember_device: credentials.remember === 'true',
                    }),
                    redirect: 'error',
                });

                const data = await apiResponse.json().catch(() => ({}));
                if (apiResponse.status === 422) throw new Error(`TwoFactorInvalid:${data?.attempts_left ?? ''}`);
                if (apiResponse.status === 429) throw new Error('TwoFactorThrottled');
                if (!apiResponse.ok || !data?.token || !data?.user) {
                    // Expired, spent, or the account changed: start again.
                    appendCookie(response, CHALLENGE_COOKIE, '', 0);
                    throw new Error('TwoFactorExpired');
                }

                appendCookie(response, CHALLENGE_COOKIE, '', 0);
                if (data.device_token) {
                    appendCookie(response, DEVICE_COOKIE, data.device_token, DEVICE_MAX_AGE);
                }

                const identityData = slimIdentity(data.user);
                return { ...identityData, laravelToken: data.token, laravelUser: identityData };
            },
        }),
    ],
    callbacks: {
        async signIn({ account }) {
            if (account?.provider !== 'google') return true;

            // Send the signed Google ID token, NOT the profile fields (see the note in jwt below).
            if (!account.id_token) throw new Error('GoogleSignInFailed');

            const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/google-sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    ...proxyHeaders(request),
                },
                body: JSON.stringify({ id_token: account.id_token, device_token: readCookie(request, DEVICE_COOKIE) }),
            });
            // A failure here used to leave a session with no laravelToken (signed in, every call
            // unauthenticated). Throwing sends them to pages.error instead.
            if (!apiResponse.ok) throw new Error('GoogleSignInFailed');

            const data = await apiResponse.json();
            if (data?.two_factor_required && data?.challenge) {
                appendCookie(response, CHALLENGE_COOKIE, data.challenge, CHALLENGE_MAX_AGE);
                const prefix = readCookie(request, 'NEXT_LOCALE') === 'ar' ? '/ar' : '';
                const base = (process.env.NEXTAUTH_URL || '').replace(/\/$/, '');
                // Returning a string redirects there and creates no session.
                return `${base}${prefix}/auth/two-factor`;
            }
            if (!data?.token || !data?.user) throw new Error('GoogleSignInFailed');

            googleResult = { token: data.token, user: data.user };
            return true;
        },
        async jwt({ token, user, account, trigger, session }) {
            // Handle Google OAuth: the Laravel call was made in the signIn callback above.
            // It posts the signed Google ID token, NOT profile fields: the backend verifies its
            // signature, issuer, audience and expiry, and reads the identity from the verified claims.
            if (account?.provider === "google" && user) {
                if (!googleResult) {
                    throw new Error('GoogleSignInFailed');
                }
                token.laravelToken = googleResult.token;
                token.laravelUser = slimIdentity(googleResult.user);
            }

            // Handle credentials login
            if ((account?.provider === "credentials" || account?.provider === "two-factor") && user) {
                token.laravelToken = (user as { laravelToken?: string }).laravelToken;
                token.laravelUser = (user as { laravelUser?: Record<string, unknown> }).laravelUser;
            }

  

            // Handle session refresh trigger. Only verification_status is allowed back into the
            // cookie — it gates the middleware (e.g. a mid-session KYC approval must unlock the
            // dashboard). Financial data is NEVER written to the token; AuthContext reads it live
            // from /user/profile so the cookie stays small.
            if (trigger === "update" && session?.verification_status && token.laravelUser) {
                token.laravelUser = {
                    ...token.laravelUser,
                    verification_status: session.verification_status,
                };
            }

            return token;
        },
        async session({ session, token }) {
            // Pass Laravel token + slim identity to the session. Financial/business/user_types
            // data is intentionally NOT here — AuthContext merges it in live from /user/profile.
            session.laravelToken = token.laravelToken;
            session.laravelUser = token.laravelUser;

            if (token.laravelUser) {
                const lu = token.laravelUser as { id?: string | number; email?: string; name?: string; role?: string; user_types_id?: number; verification_status?: 'unsubmitted' | 'pending' | 'approved' | 'rejected' };
                session.user = {
                    id: lu.id?.toString(),
                    email: lu.email,
                    name: lu.name,
                    role: lu.role,
                    user_types_id: lu.user_types_id,
                    verification_status: lu.verification_status,
                };
            }

            return session;
        }
    },
    pages: {
        signIn: '/auth/signin',
        error: '/auth/error',
    },
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60, // 30 days
    },
    jwt: {
        maxAge: 30 * 24 * 60 * 60, // 30 days - same as session
    },
    secret: process.env.NEXTAUTH_SECRET,
    debug: process.env.NODE_ENV === 'development',
    };
};

export default function auth(req: NextApiRequest, res: NextApiResponse) {
    return NextAuth(req, res, buildOptions(req, res));
}
