'use client';

import { useSudoku } from '@/store/SudokuContext';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Pause, Play } from 'lucide-react';
import React from 'react';

export function Topbar() {
    const {
        timerClock,
        timerPaused,
        mistakes,
        difficulty,
        newGame,
        setDifficulty,
        pauseTimer,
        resumeTimer,
    } = useSudoku();

    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 font-extrabold text-xl">
                <div className="rounded-md bg-primary text-primary-foreground px-2 py-1">
                    9
                </div>
                <div>Sudoku</div>
            </div>

            <div className="flex items-center gap-2">
                <Badge variant="secondary">⏱ {timerClock}</Badge>
                <Badge variant="outline">Mistakes: {mistakes}</Badge>
            </div>

            <div className="flex items-center gap-2">
                <Select
                    value={difficulty}
                    onValueChange={(v) =>
                        setDifficulty(v as 'easy' | 'medium' | 'hard' | 'expert')
                    }
                >
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                        <SelectItem value="expert">Expert</SelectItem>
                    </SelectContent>
                </Select>
                <Button onClick={() => newGame(difficulty)}>New game</Button>
                <Button
                    variant="secondary"
                    onClick={() => (timerPaused ? resumeTimer() : pauseTimer())}
                >
                    {timerPaused ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
                    {timerPaused ? 'Resume' : 'Pause'}
                </Button>
            </div>
        </div>
    );
}