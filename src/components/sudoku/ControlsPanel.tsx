'use client';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Toggle } from '@/components/ui/toggle';
import { useSudoku } from '@/store/SudokuContext';
import React from 'react';

export function ControlsPanel() {
    const {
        settings,
        toggleNoteMode,
        toggleAutoNotes,
        toggleShowConflicts,
        toggleShowMistakes,
        undoAction,
        redoAction,
        erase,
        hint,
        checkOnce,
        solveNow,
    } = useSudoku();

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <Toggle pressed={settings.noteMode} onPressedChange={toggleNoteMode}>
                    Notes
                </Toggle>
                <Toggle
                    pressed={settings.autoNotes}
                    onPressedChange={toggleAutoNotes}
                >
                    Auto-notes
                </Toggle>
                <Toggle
                    pressed={settings.showConflicts}
                    onPressedChange={toggleShowConflicts}
                >
                    Conflicts
                </Toggle>
                <Toggle
                    pressed={settings.showMistakes}
                    onPressedChange={toggleShowMistakes}
                >
                    Show mistakes
                </Toggle>
            </div>

            <Separator />

            <div className="grid grid-cols-3 gap-2">
                <Button variant="secondary" onClick={undoAction}>
                    Undo
                </Button>
                <Button variant="secondary" onClick={redoAction}>
                    Redo
                </Button>
                <Button variant="secondary" onClick={erase}>
                    Eraser
                </Button>
                <Button variant="secondary" onClick={hint}>
                    Hint
                </Button>
                <Button variant="secondary" onClick={checkOnce}>
                    Check
                </Button>
                <Button variant="destructive" onClick={solveNow}>
                    Solve
                </Button>
            </div>
        </div>
    );
}