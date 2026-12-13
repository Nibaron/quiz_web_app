import { lazy } from 'react';
import { requestFinished, requestStarted } from '../API/request-tracker';

/**
 * React.lazy for a page, counting the code download as a running request so the
 * global top progress bar shows while the page is being fetched.
 */
export const lazyPage = (importPage) =>
    lazy(() => {
        requestStarted();
        return importPage().finally(requestFinished);
    });
