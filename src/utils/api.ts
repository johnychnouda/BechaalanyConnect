import axios from 'axios';
import Router from 'next/router';
import { getSession, signOut } from 'next-auth/react';
import type { Session } from 'next-auth';

// Create axios instance with default config
const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Cache for session to avoid multiple calls
let sessionCache: Session | null = null;
let sessionCacheTime = 0;
const SESSION_CACHE_DURATION = 10 * 60 * 1000; // Increased to 10 minutes

let lastSessionFetch = 0;
const MIN_SESSION_FETCH_INTERVAL = 1000; // Minimum 1 second between session fetches

// Function to get cached session
const getCachedSession = async () => {
    const now = Date.now();

    // Return cached session if it's still valid AND has a token
    if (sessionCache && (now - sessionCacheTime) < SESSION_CACHE_DURATION && sessionCache?.laravelToken) {
        return sessionCache;
    }

    // Rate limiting: prevent too frequent session fetches, but allow if no cache exists
    if (now - lastSessionFetch < MIN_SESSION_FETCH_INTERVAL && sessionCache) {
        return sessionCache;
    }

    // Fetch fresh session
    try {
        lastSessionFetch = now;

        const session = await getSession();
        sessionCache = session;
        sessionCacheTime = now;

        return session;
    } catch (error) {
        console.error('❌ Error getting session:', error);
        return sessionCache; // Return cached session on error if available
    }
};

// First path segments of endpoints that don't need authentication.
// Locale-prefixed URLs (e.g. /en/categories/...) are matched on the segment
// after the locale.
const PUBLIC_ENDPOINT_SEGMENTS = [
    'general',
    'home',
    'categories',
    'search',
    'about',
    'contact',
    'credit-types',
    'contact-form-submit',
];

// Public endpoints whose answer depends on who asks (an admin can restrict a product or a
// variation to some user types). The token is sent when there is a session; a guest, or an
// expired token, still gets the public catalog.
const OPTIONAL_AUTH_SEGMENTS = ['home', 'categories', 'search'];

const LOCALES = ['en', 'ar'];

const firstSegment = (url?: string): string | undefined => {
    if (!url) return undefined;
    const segments = url.split('?')[0].replace(/^\//, '').split('/');
    return LOCALES.includes(segments[0]) ? segments[1] : segments[0];
};

const isOptionalAuthEndpoint = (url?: string): boolean =>
    OPTIONAL_AUTH_SEGMENTS.includes(firstSegment(url) ?? '');

const isPublicEndpoint = (url?: string): boolean => {
    if (!url) return false;
    const segments = url.split('?')[0].replace(/^\//, '').split('/');
    const first = LOCALES.includes(segments[0]) ? segments[1] : segments[0];
    return PUBLIC_ENDPOINT_SEGMENTS.includes(first);
};

/*
 * The `next/router` singleton THROWS ("No router instance found") when read
 * outside a mounted router — i.e. on the server. Reading Router.locale bare
 * made every getServerSideProps request through this instance reject before
 * it was sent, silently disabling the SSR redirects built on it.
 */
const routerLocale = (): string | undefined => {
    if (typeof window === 'undefined') return undefined;
    try {
        return Router.locale;
    } catch {
        return undefined;
    }
};

// Add request interceptor
api.interceptors.request.use(
    async (config) => {
        /*
         * Not every endpoint is locale-prefixed: /register, /verify-email,
         * /contact-form-submit and EVERY notification mutation live outside the
         * {locale} group in routes/api.php, so LocaleMiddleware never runs on them
         * and Laravel fell back to the `en` default. Sending the header on every
         * request lets ResolveRequestLocale pick the caller's language up instead.
         *
         * Router.locale is undefined before the router is ready (and on the server);
         * <html lang> is kept in sync with the active locale by _app.tsx, so it is a
         * reliable second source.
         */
        config.headers['Accept-Language'] =
            routerLocale() ||
            (typeof document !== 'undefined' ? document.documentElement.lang : '') ||
            'en';

        // Only get session for authenticated endpoints
        if (!isPublicEndpoint(config.url) || isOptionalAuthEndpoint(config.url)) {
            const session = await getCachedSession();
            if (session?.laravelToken) {
                config.headers.Authorization = `Bearer ${session.laravelToken}`;
            }
        }
        return config;
    },
    (error) => {
        // Request-phase errors have no response object
        if (error?.response?.data?.message) {
            return Promise.reject(error.response.data.message);
        }
        return Promise.reject(error);
    }
);

/**
 * The shape every rejected request now takes.
 *
 * Previously this interceptor rejected with three different things depending on which
 * branch it hit — a bare string for HTTP errors, and `{type, message}` objects for
 * network and setup errors. Callers wrote `toast.error(err)`, which rendered
 * "[object Object]" whenever the connection dropped, and the backend's machine-readable
 * `code` was thrown away entirely so no caller could branch on it.
 */
export interface ApiError {
    /** Human-readable, safe to display. */
    message: string;
    /** Machine-readable: 'insufficient_credits', 'kyc_required', 'network', … */
    code: string;
    /** HTTP status, absent for network/setup failures. */
    status?: number;
    /** Laravel 422 field errors. */
    errors?: Record<string, string[]>;
    /** Correlation id from the API for 500s — quote it in a support request. */
    ref?: string;
    /** Anything else the endpoint returned (e.g. balance/required/missing). */
    data?: Record<string, unknown>;
}

const isApiError = (value: unknown): value is ApiError =>
    typeof value === 'object' && value !== null && 'code' in value && 'message' in value;

export { isApiError };

/** Set by AuthContext: another tab signed in again, so this tab must read the new session. */
let onSessionReplaced: (() => void) | null = null;
export const setSessionReplacedHandler = (handler: (() => void) | null) => {
    onSessionReplaced = handler;
};

// The Authorization header of the token already dealt with. The token and not a flag, so a
// page's other requests failing together sign out once, and a later token can still expire.
let endedAuthorization: string | null = null;

/**
 * Called by logout() before it revokes the token, so a request refused in between does not
 * start a second sign-out with "Your session has expired". Pass null if the logout failed.
 */
export const setSigningOut = (token: string | null) => {
    endedAuthorization = token ? `Bearer ${token}` : null;
};

/**
 * The API refused this tab's token (revoked, expired, account disabled). The NextAuth cookie
 * does not know that: without this the site kept showing the customer as signed in, with a
 * balance of 0. Only called for a 401 to a request that carried a token, so a wrong password
 * or a wrong two-factor code, which are sent without one, never sign anybody out.
 */
const endSession = async (authorization: string) => {
    if (endedAuthorization === authorization) return;
    endedAuthorization = authorization;

    try {
        const session = await getSession({ broadcast: false });
        if (!session?.laravelToken) {
            // Already signed out, or the session could not be read: a later 401 may try again.
            endedAuthorization = null;
            return;
        }
        if (`Bearer ${session.laravelToken}` !== authorization) {
            sessionCache = session;
            sessionCacheTime = Date.now();
            onSessionReplaced?.();
            return;
        }

        const path = Router.asPath;
        if (/^\/account-(dashboard|verification)/.test(path)) {
            const prefix = Router.locale && Router.locale !== Router.defaultLocale ? `/${Router.locale}` : '';
            await signOut({ callbackUrl: `${prefix}/auth/signin?expired=1&callbackUrl=${encodeURIComponent(path)}` });
            return;
        }

        // Anywhere else stay on the page, so a half-filled purchase form is not lost.
        await signOut({ redirect: false });
        clearSessionCache();
    } catch (error) {
        endedAuthorization = null;
        console.error('Could not end the expired session:', error);
    }
};

// Add response interceptor
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            const { data, status } = error.response;

            // Not awaited: the caller gets its error now and can show it.
            const authorization = error.config?.headers?.Authorization;
            if (status === 401 && typeof window !== 'undefined' && typeof authorization === 'string') {
                void endSession(authorization);
            }

            const apiError: ApiError = {
                message: data?.message || 'Something went wrong. Please try again.',
                code: data?.code || 'http_error',
                status,
                errors: data?.errors,
                ref: data?.ref,
                data,
            };

            return Promise.reject(apiError);
        }

        if (error.request) {
            // Request left the browser, nothing came back.
            return Promise.reject({
                message: 'No response from the server. Please check your internet connection.',
                code: 'network',
            } as ApiError);
        }

        return Promise.reject({
            message: 'The request could not be sent. Please try again.',
            code: 'request_setup',
        } as ApiError);
    }
);

// Function to clear session cache (useful for logout)
export const clearSessionCache = () => {
    sessionCache = null;
    sessionCacheTime = 0;
};

// Function to manually refresh session cache
export const refreshSessionCache = async () => {
    sessionCache = null;
    sessionCacheTime = 0;
    return await getCachedSession();
};

export default api;
