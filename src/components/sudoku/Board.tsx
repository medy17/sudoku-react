'use client';

import React from 'react';
import { useSudoku } from '@/store/SudokuContext';
import { Cell } from './Cell';

export function Board() {
    const { grid } = useSudoku();

    return (
        <div
            role="grid"
            aria-label="Sudoku board"
            className="grid grid-cols-9 gap-0 w-full max-w-[640px] mx-auto"
        >
            {grid.map((row, r) =>
                row.map((_, c) => <Cell key={`${r}-${c}`} r={r} c={c} />)
            )}
        </div>
    );
}