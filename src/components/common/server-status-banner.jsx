import { useEffect, useState } from 'react';
import { Spin } from 'antd';
import useServerStatus from '../../hooks/useServerStatus';
import useTranslation from '../../hooks/useTranslation';
import { CheckIcon, WarningIcon } from '../../assets/icons';

const EXPECTED_WAKE_SECONDS = 45;
const CONNECTED_VISIBLE_MS = 3_000;

/**
 * Small card at the bottom of the screen while the sleeping API server starts up.
 * Shows nothing when the server answers quickly.
 */
export default function ServerStatusBanner() {
    const { status, wasWaking, startedAt, retry } = useServerStatus();
    const { t, n } = useTranslation();
    const [seconds, setSeconds] = useState(0);
    const [showConnected, setShowConnected] = useState(false);

    // Elapsed time while waking up
    useEffect(() => {
        if (status !== 'waking') return;
        const tick = () => setSeconds(Math.floor((Date.now() - startedAt) / 1000));
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [status, startedAt]);

    // Briefly confirm the connection when the user had to wait
    useEffect(() => {
        if (status !== 'ready' || !wasWaking) return;
        setShowConnected(true);
        const timer = setTimeout(() => setShowConnected(false), CONNECTED_VISIBLE_MS);
        return () => clearTimeout(timer);
    }, [status, wasWaking]);

    let content = null;

    if (status === 'waking') {
        const progress = Math.min(95, Math.round((seconds / EXPECTED_WAKE_SECONDS) * 100));
        content = (
            <div className="flex items-start gap-3">
                <Spin size="small" className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-primary">{t('server.wakingTitle')}</p>
                        <span className="shrink-0 text-xs tabular-nums text-muted">{t('server.elapsed', { seconds })}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted">{t('server.wakingText')}</p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-primary-50">
                        <div className="h-full rounded-full bg-secondary transition-[width] duration-1000 ease-linear" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-1 text-right text-[11px] text-muted">{n(progress)}%</p>
                </div>
            </div>
        );
    } else if (status === 'offline') {
        content = (
            <div className="flex items-start gap-3">
                <WarningIcon className="text-xl leading-none text-danger" />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-danger">{t('server.offlineTitle')}</p>
                    <p className="mt-0.5 text-sm text-muted">{t('server.offlineText')}</p>
                    <button type="button" className="btn-primary mt-3 !py-1.5 text-sm" onClick={retry}>
                        {t('common.tryAgain')}
                    </button>
                </div>
            </div>
        );
    } else if (showConnected) {
        content = (
            <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-xs text-white" aria-hidden="true"><CheckIcon /></span>
                <p className="font-semibold text-success">{t('server.connected')}</p>
            </div>
        );
    }

    return (
        <div
            className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4"
            role="status"
            aria-live="polite"
        >
            {content && (
                <div className="pointer-events-auto w-full max-w-sm rounded-2xl border border-primary-100 bg-white/95 p-4 shadow-card-hover backdrop-blur-md">
                    {content}
                </div>
            )}
        </div>
    );
}
