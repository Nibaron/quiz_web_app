import { useContext } from 'react';
import { ServerStatusContext } from '../context';

/** { status: 'checking' | 'waking' | 'ready' | 'offline', wasWaking, startedAt, retry } */
export default function useServerStatus() {
    const context = useContext(ServerStatusContext);
    if (!context) throw new Error('useServerStatus must be used inside <ServerStatusProvider>');
    return context;
}
