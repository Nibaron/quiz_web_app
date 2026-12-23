import axios from "axios";
import { requestFinished, requestStarted } from "./request-tracker";
import { clearSession, getSession, isTokenExpired, readStoredSession, setSession } from "./auth-session";
import { reportApiError } from "../sentry";

export const SERVER_BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;

// The API is hosted on a platform that puts it to sleep when idle. Waking it up
// can take close to a minute, so requests get a long timeout and are retried.
const REQUEST_TIMEOUT_MS = 70_000;
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 15_000];
const GATEWAY_ERRORS = [502, 503, 504];
const SAFE_METHODS = ['get', 'head', 'options'];

export const api = axios.create({
    baseURL: SERVER_BASE_URL,
    timeout: REQUEST_TIMEOUT_MS,
});

/*
 * Global loader: a request is counted from its first attempt until it is finally
 * done (all retries included), so the loader never blinks between retries.
 * A request can opt out with { globalLoader: false }.
 */
const tracked = (config) => config && config.globalLoader !== false;

api.interceptors.request.use((config) => {
    // One id per request (kept across retries): the gateway, the backend log and
    // Sentry all show it, so a problem can be followed end to end
    if (!config.headers['X-Request-Id']) {
        config.headers['X-Request-Id'] = crypto.randomUUID();
    }
    if (tracked(config) && !config.__counted) {
        requestStarted();
        config.__counted = true;
    }
    return config;
});

const finishAttempt = (config) => {
    if (config?.__counted) {
        config.__counted = false;
        requestFinished();
    }
};

api.interceptors.response.use(
    (response) => {
        finishAttempt(response.config);
        return response;
    },
    (error) => {
        // A request that will be retried is still in progress
        if (!shouldRetry(error)) {
            finishAttempt(error?.config);
            if (!axios.isCancel(error)) reportApiError(error);
        }
        return Promise.reject(error);
    }
);

/**
 * Retry when the server is probably still starting:
 * - 502/503/504 from the hosting gateway: the request never reached the app, safe for any method.
 * - No response at all (network error / timeout): only for read requests, so a POST
 *   (e.g. submitting a quiz) is never sent twice.
 * A request can opt out with { retry: false }.
 */
const shouldRetry = (error) => {
    const config = error?.config;
    if (!config || config.retry === false || axios.isCancel(error)) return false;
    if ((config.__retryCount ?? 0) >= RETRY_DELAYS_MS.length) return false;

    const status = error.response?.status;
    if (GATEWAY_ERRORS.includes(status)) return true;
    const method = (config.method ?? 'get').toLowerCase();
    return !error.response && SAFE_METHODS.includes(method);
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (!shouldRetry(error)) return Promise.reject(error);

        const config = error.config;
        const delay = RETRY_DELAYS_MS[config.__retryCount ?? 0];
        config.__retryCount = (config.__retryCount ?? 0) + 1;
        await new Promise(resolve => setTimeout(resolve, delay));
        return api(config);
    }
);

/*
 * Authentication.
 * The access token lives 15 minutes, so after the server has slept it has
 * almost always expired. Public pages (categories, quiz lists) still answer
 * without a valid token, just without the user's progress, so the token is
 * refreshed BEFORE the request when it has expired, and again after a 401.
 * A request can opt out with { skipAuth: true } (login, register, refresh).
 */
const AUTH_REJECTED_STATUSES = [400, 401, 403];
let refreshPromise = null;

const requestNewTokens = async () => {
    const { refreshToken } = getSession();
    if (!refreshToken) {
        clearSession();
        throw Object.assign(new Error('Not signed in'), { sessionExpired: true });
    }

    try {
        const response = await api.post('/auth/refresh-token', { refreshToken }, { skipAuth: true });
        const tokens = response?.data?.data ?? {};
        if (!tokens.accessToken) throw new Error('No access token in the refresh response');

        setSession(prev => ({
            ...prev,
            authToken: tokens.accessToken,
            // The server issues a new refresh token every time; the old one stops working
            refreshToken: tokens.refreshToken ?? prev.refreshToken,
        }));
        return tokens.accessToken;
    } catch (error) {
        if (AUTH_REJECTED_STATUSES.includes(error?.response?.status)) {
            // Another tab may have refreshed with the same token a moment ago
            const stored = readStoredSession();
            if (stored.authToken && stored.refreshToken && stored.refreshToken !== refreshToken) {
                setSession(stored);
                return stored.authToken;
            }
            clearSession();
            error.sessionExpired = true;
        }
        // Network or server errors: keep the session, the user can try again
        throw error;
    }
};

/** One refresh at a time: requests that need it meanwhile wait for the same result. */
export const refreshSession = () => {
    if (!refreshPromise) {
        refreshPromise = requestNewTokens().finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
};

const bearerOf = (config) => {
    const header = config?.headers?.Authorization ?? config?.headers?.authorization;
    return typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : null;
};

api.interceptors.request.use(async (config) => {
    if (config.skipAuth) return config;

    let { authToken } = getSession();
    if (authToken && !config.__anonymous && isTokenExpired(authToken)) {
        try {
            authToken = await refreshSession();
        } catch (error) {
            // Session gone: send as a guest. Network error: send the old token,
            // the 401 handler below tries the refresh again.
            if (error.sessionExpired) authToken = null;
        }
    }

    if (authToken && !config.__anonymous) {
        config.headers.Authorization = `Bearer ${authToken}`;
    } else {
        delete config.headers.Authorization;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const config = error?.config;
        const sentToken = bearerOf(config);
        if (error?.response?.status !== 401 || !config || config.skipAuth || config.__authRetried || !sentToken) {
            return Promise.reject(error);
        }
        config.__authRetried = true;

        try {
            // Refresh unless another request already did while this one was on its way
            const { authToken } = getSession();
            if (!authToken || authToken === sentToken) await refreshSession();
        } catch (refreshError) {
            // Signed out now: a read request is sent again as a guest, so public
            // pages still load (protected pages redirect to login on their own)
            const method = (config.method ?? 'get').toLowerCase();
            if (refreshError.sessionExpired && SAFE_METHODS.includes(method)) {
                config.__anonymous = true;
                return api(config);
            }
            return Promise.reject(error);
        }
        return api(config);
    }
);
