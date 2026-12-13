import { useEffect, useState } from 'react';

/**
 * Circular progress ring in the app theme. Animates from 0 to the given percentage.
 */
const CircularProgressBar = ({ percentage = 0, size = 140, strokeWidth = 12, label, formatNumber = String }) => {
    const safe = Math.min(Math.max(Number(percentage) || 0, 0), 100);
    const [shown, setShown] = useState(0);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setShown(safe));
        return () => cancelAnimationFrame(frame);
    }, [safe]);

    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (circumference * shown) / 100;

    return (
        <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={strokeWidth}
                    className="stroke-white/70"
                />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className="stroke-secondary transition-[stroke-dashoffset] duration-1000 ease-out"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-primary">
                <span className="text-3xl font-bold leading-none">{formatNumber(Math.round(safe))}%</span>
                {label && <span className="mt-1 text-xs uppercase tracking-wide text-primary/60">{label}</span>}
            </div>
        </div>
    );
};

export default CircularProgressBar;
