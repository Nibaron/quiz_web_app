/**
 * Counts API requests that are in progress, so the UI can show one global
 * loading indicator. Components subscribe with useActiveRequests().
 */
let active = 0;
const listeners = new Set();

const notify = () => listeners.forEach(listener => listener());

export const requestStarted = () => {
    active += 1;
    notify();
};

export const requestFinished = () => {
    active = Math.max(0, active - 1);
    notify();
};

export const getActiveRequests = () => active;

export const subscribeToRequests = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
