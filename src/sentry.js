/**
 * Sentry error reporting for the browser. Imported first in main.jsx.
 * Without VITE_SENTRY_DSN (e.g. a fresh clone) Sentry stays off and nothing is sent.
 */
import * as Sentry from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN;

Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    environment: import.meta.env.MODE,
    // No IP address, cookies or request bodies
    sendDefaultPii: false,
});

/**
 * Reports an API call that failed for good (after retries): a server error (5xx)
 * or no response at all. Expected errors (4xx like a wrong password) are not sent.
 * The request id links this report to the gateway and backend logs.
 */
export function reportApiError(error) {
    const status = error?.response?.status;
    if (status && status < 500) return;

    const config = error?.config ?? {};
    const method = (config.method ?? 'get').toUpperCase();
    const url = config.url ?? '';
    const requestId = error?.response?.headers?.['x-request-id'] ?? config.headers?.['X-Request-Id'];

    Sentry.withScope((scope) => {
        scope.setTag('request_id', requestId ?? 'unknown');
        scope.setTag('api_status', String(status ?? 'no-response'));
        scope.setContext('api', { method, url, status, message: error?.response?.data?.message });
        // Group reports by endpoint and status instead of by stack trace
        scope.setFingerprint(['api-error', method, url.replace(/[0-9a-f-]{36}/gi, ':id'), String(status ?? 'none')]);
        Sentry.captureException(error);
    });
}

export { Sentry };
