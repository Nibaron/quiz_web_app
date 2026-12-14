import { useEffect, useMemo, useRef, useState } from 'react';

import { HeartFilledIcon } from '../../assets/icons';
import { FAVORITES_KEY, groupElementId } from '../../utils/quiz-index';

// Smallest comfortable height for one letter; with less room some letters become dots
const MIN_LETTER_HEIGHT = 13;

/**
 * Vertical letter bar beside a list, like the A-Z index in a phone's contacts. It sticks
 * below the header while the list scrolls and stops where the list ends.
 * Tap a letter, or drag along the bar, to scroll the list to that letter's group.
 * Letters with no quizzes are dimmed; choosing one jumps to the next letter that has quizzes.
 *
 * letters:   every letter to show, in order (FAVORITES_KEY shows a heart)
 * available: letters that have a group in the list
 */
export default function AlphabetIndex({ letters, available, label }) {
    const barRef = useRef(null);
    const [barHeight, setBarHeight] = useState(0);
    const [active, setActive] = useState(null);
    const [dragging, setDragging] = useState(false);

    useEffect(() => {
        const bar = barRef.current;
        if (!bar) return undefined;
        const observer = new ResizeObserver(([entry]) => setBarHeight(entry.contentRect.height));
        observer.observe(bar);
        return () => observer.disconnect();
    }, []);

    // When the bar is too short for every letter, letters that have quizzes stay and each
    // run of empty letters becomes one dot. A dot stands for the first letter of its run.
    const visible = useMemo(() => {
        const capacity = Math.max(1, Math.floor(barHeight / MIN_LETTER_HEIGHT));
        if (barHeight === 0 || letters.length <= capacity) {
            return letters.map((letter) => ({ letter, dot: false, key: letter }));
        }
        const items = [];
        letters.forEach((letter) => {
            if (available.has(letter)) {
                items.push({ letter, dot: false, key: letter });
            } else if (!items.length || !items[items.length - 1].dot) {
                items.push({ letter, dot: true, key: `dot-${letter}` });
            }
        });
        if (items.length <= capacity) return items;
        // Still too many: keep every n-th item so the bar never overflows
        const step = Math.ceil(items.length / capacity);
        return items.filter((_, i) => i % step === 0);
    }, [letters, available, barHeight]);

    const jumpTo = (letter) => {
        const start = letters.indexOf(letter);
        const target = letters.slice(start).find((l) => available.has(l))
            ?? [...letters.slice(0, start)].reverse().find((l) => available.has(l));
        if (!target) return;
        setActive(target);
        document.getElementById(groupElementId(target))?.scrollIntoView({ block: 'start' });
    };

    // Map the pointer's height on the bar to the item shown there (dragging works over dots too)
    const letterAt = (clientY) => {
        const rect = barRef.current.getBoundingClientRect();
        const ratio = Math.min(0.999, Math.max(0, (clientY - rect.top) / rect.height));
        return visible[Math.floor(ratio * visible.length)]?.letter;
    };

    const handlePointerDown = (event) => {
        event.preventDefault();
        barRef.current.setPointerCapture?.(event.pointerId);
        setDragging(true);
        jumpTo(letterAt(event.clientY));
    };

    const handlePointerMove = (event) => {
        if (dragging) jumpTo(letterAt(event.clientY));
    };

    const stopDragging = () => setDragging(false);

    const handleKeyDown = (event, letter) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            jumpTo(letter);
        }
    };

    return (
        <nav
            aria-label={label}
            className="sticky top-24 z-20 flex h-[calc(100vh-8rem)] max-h-[44rem] w-6 shrink-0 items-stretch self-start"
        >
            <div
                ref={barRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={stopDragging}
                onPointerCancel={stopDragging}
                className={`flex w-full touch-none select-none flex-col items-center justify-between rounded-full py-2 transition-colors ${dragging ? 'bg-primary-100/90' : 'bg-white/70 backdrop-blur-sm'}`}
            >
                {visible.map((item) => {
                    if (item.dot) {
                        return <span key={item.key} className="text-[8px] leading-none text-muted/60" aria-hidden="true">•</span>;
                    }
                    const { letter } = item;
                    const enabled = available.has(letter);
                    const isActive = active === letter;
                    return (
                        <span
                            key={item.key}
                            role="link"
                            tabIndex={enabled ? 0 : -1}
                            aria-disabled={!enabled}
                            aria-label={letter === FAVORITES_KEY ? undefined : letter}
                            onKeyDown={(event) => handleKeyDown(event, letter)}
                            className={`flex h-3 min-h-0 w-full items-center justify-center text-[10px] font-semibold leading-none ${enabled ? 'cursor-pointer text-secondary' : 'text-muted/40'} ${isActive ? 'scale-125 text-primary' : ''}`}
                        >
                            {letter === FAVORITES_KEY ? <HeartFilledIcon className="text-[9px] text-rose-500" /> : letter}
                        </span>
                    );
                })}
            </div>

            {/* Big letter bubble while dragging, like on a phone */}
            {dragging && active && (
                <span
                    className="pointer-events-none fixed right-12 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-white shadow-lg"
                    aria-hidden="true"
                >
                    {active === FAVORITES_KEY ? <HeartFilledIcon /> : active}
                </span>
            )}
        </nav>
    );
}
