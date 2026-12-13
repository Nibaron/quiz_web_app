import { useSyncExternalStore } from 'react';
import { getActiveRequests, subscribeToRequests } from '../API/request-tracker';

/** Number of API requests currently in flight (re-renders when it changes) */
export default function useActiveRequests() {
    return useSyncExternalStore(subscribeToRequests, getActiveRequests);
}
