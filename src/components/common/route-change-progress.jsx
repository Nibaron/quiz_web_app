import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { requestFinished, requestStarted } from '../../API/request-tracker';

// Long enough for the bar to appear and for the new page to start its own requests,
// which then keep the bar running until the page's data has arrived.
const NAVIGATION_PULSE_MS = 450;

/**
 * Starts the top progress bar on every page change (links, back / forward) and
 * scrolls new pages to the top. URL fixes done with "replace" (e.g. slug updates)
 * are ignored.
 */
export default function RouteChangeProgress() {
    const { pathname } = useLocation();
    const navigationType = useNavigationType();
    const firstRender = useRef(true);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return undefined;
        }
        if (navigationType === 'REPLACE') return undefined;

        if (navigationType === 'PUSH') window.scrollTo({ top: 0 });

        // Count this navigation once, and finish it exactly once
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            requestFinished();
        };

        requestStarted();
        const timer = setTimeout(finish, NAVIGATION_PULSE_MS);
        return () => {
            clearTimeout(timer);
            finish();
        };
    }, [pathname, navigationType]);

    return null;
}
