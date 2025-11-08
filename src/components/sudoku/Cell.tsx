'use client';

import React, { useMemo } from 'react';
import { useSudoku, cellClasses } from '@/store/SudokuContext';
import { useLongPress } from '@/hooks/useLongPress';

export function Cell({ r, c }: { r: number; c: number }) {
    const { grid, notes, puzzle, selected, settings, select, setDigit, moveSel, toggleNoteMode } =
        useSudoku();

    const cls = useMemo(
        () =>
            cellClasses(
                { grid, notes, puzzle, selected, settings } as any,
                r,
                c
            ),
        [grid, notes, puzzle, selected, settings, r, c]
    );

    const { onTouchStart, onTouchEnd } = useLongPress(() => {
        toggleNoteMode();
    }, 420);

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (/^[1-9]$/.test(e.key)) {
            setDigit(+e.key);
            e.preventDefault();
        } else if (
            e.key === 'Backspace' ||
            e.key === 'Delete' ||
            e.key === '0'
        ) {
            setDigit(0);
            e.preventDefault();
        } else if (e.key === 'ArrowUp') {
            moveSel(-1, 0);
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            moveSel(1, 0);
            e.preventDefault();
        } else if (e.key === 'ArrowLeft') {
            moveSel(0, -1);
            e.preventDefault();
        } else if (e.key === 'ArrowRight') {
            moveSel(0, 1);
            e.preventDefault();
        }
    };

    const v = grid[r][c];
    const given = puzzle[r][c] !== 0;
    const cellBg = cls.selected
        ? 'bg-primary/10'
        : cls.same
            ? 'bg-secondary'
            : cls.highlight
                ? 'bg-muted'
                : 'bg-background';

    const border = 'border border-border';
    const conflict = cls.conflict ? 'ring-2 ring-destructive/50' : '';
    const wrong = cls.wrong ? 'bg-destructive/10' : '';
    const givenCls = given ? 'font-extrabold text-foreground' : '';

    return (
        <div
            role="gridcell"
            tabIndex={0}
            aria-label={`Cell r${r + 1} c${c + 1}`}
            className={`relative flex items-center justify-center ${border} ${cellBg} ${conflict} ${wrong} ${givenCls} select-none`}
            style={{ aspectRatio: '1 / 1' }}
            onClick={() => select(r, c)}
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
        >
            {v !== 0 ? (
                <div className="text-xl font-extrabold">{v}</div>
            ) : (
                <div className="pointer-events-none grid grid-cols-3 grid-rows-3 gap-0.5 p-1">
                    {Array.from({ length: 9 }, (_, i) => i + 1).map((d) => (
                        <div
                            key={d}
                            className={`flex items-center justify-center text-[10px] ${
                                notes[r][c][d] ? 'opacity-80' : 'opacity-0'
                            }`}
                        >
                            {d}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}