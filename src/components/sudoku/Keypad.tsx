'use client';

import { Button } from '@/components/ui/button';
import { useSudoku } from '@/store/SudokuContext';
import React from 'react';

export function Keypad() {
    const { setDigit, counts } = useSudoku();

    return (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-5">
            {Array.from({ length: 9 }, (_, i) => i + 1).map((d) => {
                const used = counts[d] || 0;
                const remain = 9 - used;
                return (
                    <Button
                        key={d}
                        variant="secondary"
                        className="relative py-6 font-extrabold"
                        onClick={() => setDigit(d, true)}
                        disabled={remain <= 0}
                    >
                        {d}
                        <span className="absolute right-2 bottom-1 text-[10px] opacity-70">
              {remain}
            </span>
                    </Button>
                );
            })}
            <Button
                variant="secondary"
                className="py-6 font-bold"
                onClick={() => setDigit(0, true)}
            >
                ⌫
            </Button>
        </div>
    );
}