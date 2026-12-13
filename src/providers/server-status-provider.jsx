import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { ServerStatusContext } from '../context';
import { SERVER_BASE_URL } from '../API';

const HEALTH_URL = `${SERVER_BASE_URL}/health`;
const SLOW_AFTER_MS = 2_500;      // show the "waking up" banner after this long
const GIVE_UP_AFTER_MS = 120_000; // then show "cannot reach the server"
const PING_TIMEOUT_MS = 65_000;
const PING_INTERVAL_MS = 3_000;

/**
 * Pings the API once when the app opens, so a sleeping server starts waking up
 * right away, and tells the UI how that is going:
 * 'checking' -> ('waking') -> 'ready'   or   'offline' after GIVE_UP_AFTER_MS.
 * `wasWaking` is true when the user had to wait, so the UI can say "connected".
 */
export default function ServerStatusProvider({ children }) {
    const [status, setStatus] = useState('checking');
    const [wasWaking, setWasWaking] = useState(false);
    const [startedAt, setStartedAt] = useState(() => Date.now());
    const [attempt, setAttempt] = useState(0);
    const cancelledRef = useRef(false);

    useEffect(() => {
        cancelledRef.current = false;
        const start = Date.now();
        setStartedAt(start);
        setStatus('checking');

        const slowTimer = setTimeout(() => {
            if (!cancelledRef.current) {
                setStatus(current => (current === 'checking' ? 'waking' : current));
                setWasWaking(true);
            }
        }, SLOW_AFTER_MS);

        let retryTimer;
        const ping = async () => {
            try {
                await axios.get(HEALTH_URL, { timeout: PING_TIMEOUT_MS });
                if (!cancelledRef.current) setStatus('ready');
            } catch {
                if (cancelledRef.current) return;
                if (Date.now() - start < GIVE_UP_AFTER_MS) {
                    retryTimer = setTimeout(ping, PING_INTERVAL_MS);
                } else {
                    setStatus('offline');
                }
            }
        };
        ping();

        return () => {
            cancelledRef.current = true;
            clearTimeout(slowTimer);
            clearTimeout(retryTimer);
        };
    }, [attempt]);

    const retry = useCallback(() => setAttempt(a => a + 1), []);

    const value = useMemo(
        () => ({ status, wasWaking, startedAt, retry }),
        [status, wasWaking, startedAt, retry]
    );

    return <ServerStatusContext.Provider value={value}>{children}</ServerStatusContext.Provider>;
}
