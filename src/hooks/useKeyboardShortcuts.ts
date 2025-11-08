'use client';

import { useEffect } from 'react';

export type Handlers = {
    onDigit: (d: number) => void;
    onClear: () => void;
    onArrow: (dr: number, dc: number) => void;
    onToggleNote: () => void;
    onToggleAuto: () => void;
    onHint: () => void;
    onToggleMistakes: () => void;
    onToggleConflicts: () => void;
    onUndo: () => void;
    onRedo: () => void;
};

export function useKeyboardShortcuts(h: Handlers) {
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            const ctrl = e.ctrlKey || e.metaKey;
            if (/^[1-9]$/.test(e.key)) {
                h.onDigit(+e.key);
                e.preventDefault();
            } else if (
                e.key === 'Backspace' ||
                e.key === 'Delete' ||
                e.key === '0'
            ) {
                h.onClear();
                e.preventDefault();
            } else if (e.key === 'ArrowUp') {
                h.onArrow(-1, 0);
                e.preventDefault();
            } else if (e.key === 'ArrowDown') {
                h.onArrow(1, 0);
                e.preventDefault();
            } else if (e.key === 'ArrowLeft') {
                h.onArrow(0, -1);
                e.preventDefault();
            } else if (e.key === 'ArrowRight') {
                h.onArrow(0, 1);
                e.preventDefault();
            } else if (ctrl && e.key.toLowerCase() === 'z') {
                h.onUndo();
                e.preventDefault();
            } else if (ctrl && e.key.toLowerCase() === 'y') {
                h.onRedo();
                e.preventDefault();
            } else {
                const k = e.key.toLowerCase();
                if (k === 'n') h.onToggleNote();
                else if (k === 'a') h.onToggleAuto();
                else if (k === 'h') h.onHint();
                else if (k === 'm') h.onToggleMistakes();
                else if (k === 'c') h.onToggleConflicts();
            }
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [h]);
}