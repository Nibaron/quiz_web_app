/**
 * The signed-in session ({ user, authToken, refreshToken }), kept in one place
 * outside React so the axios interceptors always read the latest tokens.
 * AuthProvider exposes it to components; it is saved in localStorage and kept
 * in step across browser tabs.
 */
const STORAGE_KEY = 'auth';

export const readStoredSession = () => {
    try {
        const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return value && typeof value === 'object' ? value : {};
    } catch {
        return {};
    }
};

let session = readStoredSession();
const listeners = new Set();
const notify = () => listeners.forEach(listener => listener());

export const getSession = () => session;

/** Accepts a new session object or an updater function, like React's setState. */
export const setSession = (next) => {
    const value = typeof next === 'function' ? next(session) : next;
    session = value && typeof value === 'object' ? value : {};
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    notify();
};

export const clearSession = () => setSession({});

export const subscribeSession = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

// Another tab signed in, signed out or refreshed the tokens: use its session.
// Refresh tokens are single use, so an old copy here would log this tab out.
window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    session = readStoredSession();
    notify();
});

/** Expiry time (ms) read from a JWT, or null when it cannot be read. */
const tokenExpiresAt = (token) => {
    try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const { exp } = JSON.parse(atob(payload));
        return typeof exp === 'number' ? exp * 1000 : null;
    } catch {
        return null;
    }
};

/** True when the token has expired or will within marginMs. */
export const isTokenExpired = (token, marginMs = 30_000) => {
    const expiresAt = tokenExpiresAt(token);
    return expiresAt !== null && expiresAt - marginMs <= Date.now();
};
