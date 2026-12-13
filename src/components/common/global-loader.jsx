import { useEffect, useState } from 'react';
import { Progress } from 'antd';
import useActiveRequests from '../../hooks/useActiveRequests';
import useTranslation from '../../hooks/useTranslation';

const SHOW_DELAY_MS = 200;   // quick requests never flash the bar
const FINISH_MS = 350;       // time the full bar stays before fading out
const CREEP_EVERY_MS = 300;
const CREEP_LIMIT = 90;      // never reach 100% until the requests are done

/**
 * Thin progress bar at the top of the page while any API request, page download
 * or page change is in progress (see API/request-tracker.js).
 */
export default function GlobalLoader() {
    const active = useActiveRequests() > 0;
    const { t } = useTranslation();
    const [visible, setVisible] = useState(false);
    const [percent, setPercent] = useState(0);

    // Show after a short delay; when everything finishes, fill the bar and fade out
    useEffect(() => {
        if (active) {
            const timer = setTimeout(() => {
                setVisible(true);
                setPercent(current => Math.max(current, 12));
            }, SHOW_DELAY_MS);
            return () => clearTimeout(timer);
        }
        setPercent(current => (current > 0 ? 100 : 0));
        const timer = setTimeout(() => {
            setVisible(false);
            setPercent(0);
        }, FINISH_MS);
        return () => clearTimeout(timer);
    }, [active]);

    // Creep forward while waiting, slowing down as it gets closer to the limit
    useEffect(() => {
        if (!active || !visible) return;
        const timer = setInterval(() => {
            setPercent(current => (current < CREEP_LIMIT ? current + (CREEP_LIMIT - current) * 0.08 : current));
        }, CREEP_EVERY_MS);
        return () => clearInterval(timer);
    }, [active, visible]);

    if (!visible) return null;

    return (
        <div
            className={`pointer-events-none fixed inset-x-0 top-0 z-[100] transition-opacity duration-300 ${active ? 'opacity-100' : 'opacity-0'}`}
            role="progressbar"
            aria-label={t('common.loading')}
            aria-busy={active}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
        >
            <Progress
                percent={percent}
                showInfo={false}
                size={{ height: 3 }}
                strokeLinecap="square"
                strokeColor={{ from: '#7C3AED', to: '#C4B5FD' }}
                railColor="transparent"
                className="!m-0 block !leading-none [&_.ant-progress-outer]:!pe-0 [&_.ant-progress-bg]:shadow-[0_0_10px_#7C3AED,0_0_4px_#7C3AED]"
            />
        </div>
    );
}
