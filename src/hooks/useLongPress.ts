'use client';

import { useCallback, useRef } from 'react';

export function useLongPress(
    onLongPress: () => void,
    delay = 420
) {
    const timer = useRef<number | null>(null);

    const onTouchStart = useCallback(() => {
        if (timer.current != null) {
            window.clearTimeout(timer.current);
        }
        timer.current = window.setTimeout(onLongPress, delay);
    }, [onLongPress, delay]);

    const onTouchEnd = useCallback(() => {
        if (timer.current != null) {
            window.clearTimeout(timer.current);
            timer.current = null;
        }
    }, []);

    return { onTouchStart, onTouchEnd };
}