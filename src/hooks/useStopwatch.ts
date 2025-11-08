'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type StopwatchState = {
    startTs: number | null;
    elapsedMs: number;
    paused: boolean;
};

export function msToClock(ms: number): string {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    return `${mm}:${ss}`;
}

export function useStopwatch() {
    const [state, setState] = useState<StopwatchState>({
        startTs: null,
        elapsedMs: 0,
        paused: false,
    });
    const raf = useRef<number | null>(null);

    const tick = useCallback(() => {
        setState((s) => {
            if (s.paused || s.startTs == null) return s;
            const elapsed = Date.now() - s.startTs;
            return { ...s, elapsedMs: elapsed };
        });
        raf.current = requestAnimationFrame(tick);
    }, []);

    useEffect(() => {
        if (!state.paused && state.startTs != null && raf.current == null) {
            raf.current = requestAnimationFrame(tick);
        }
        return () => {
            if (raf.current != null) cancelAnimationFrame(raf.current);
            raf.current = null;
        };
    }, [state.paused, state.startTs, tick]);

    const start = useCallback((reset = true) => {
        setState((s) => {
            if (reset) {
                return {
                    startTs: Date.now(),
                    elapsedMs: 0,
                    paused: false,
                };
            }
            if (s.startTs == null) {
                return {
                    ...s,
                    startTs: Date.now() - s.elapsedMs,
                    paused: false,
                };
            }
            return { ...s, paused: false };
        });
    }, []);

    const pause = useCallback(() => {
        setState((s) => {
            if (s.paused || s.startTs == null) return s;
            const elapsed = Date.now() - s.startTs;
            return { startTs: s.startTs, elapsedMs: elapsed, paused: true };
        });
    }, []);

    const resume = useCallback(() => {
        setState((s) => {
            if (!s.paused) return s;
            return {
                startTs: Date.now() - s.elapsedMs,
                elapsedMs: s.elapsedMs,
                paused: false,
            };
        });
    }, []);

    const stop = useCallback(() => {
        setState((s) => ({ ...s, paused: true }));
    }, []);

    const reset = useCallback(() => {
        setState({ startTs: null, elapsedMs: 0, paused: false });
    }, []);

    return {
        state,
        start,
        pause,
        resume,
        stop,
        reset,
        clock: msToClock(state.elapsedMs),
    };
}