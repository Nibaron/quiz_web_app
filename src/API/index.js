import axios from "axios";
import { requestFinished, requestStarted } from "./request-tracker";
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
