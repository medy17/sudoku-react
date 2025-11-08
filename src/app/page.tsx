'use client';

import { Topbar } from '@/components/sudoku/Topbar';
import { Board } from '@/components/sudoku/Board';
import { ControlsPanel } from '@/components/sudoku/ControlsPanel';
import { Keypad } from '@/components/sudoku/Keypad';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useSudoku } from '@/store/SudokuContext';

export default function Page() {
    const {
        setDigit,
        moveSel,
        toggleNoteMode,
        toggleAutoNotes,
        hint,
        toggleShowMistakes,
        toggleShowConflicts,
        undoAction,
        redoAction,
    } = useSudoku();

    useKeyboardShortcuts({
        onDigit: (d) => setDigit(d),
        onClear: () => setDigit(0),
        onArrow: (dr, dc) => moveSel(dr, dc),
        onToggleNote: () => toggleNoteMode(),
        onToggleAuto: () => toggleAutoNotes(),
        onHint: () => hint(),
        onToggleMistakes: () => toggleShowMistakes(),
        onToggleConflicts: () => toggleShowConflicts(),
        onUndo: () => undoAction(),
        onRedo: () => redoAction(),
    });

    return (
        <div className="container mx-auto p-4 space-y-4">
            <Topbar />

            <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
                <Card className="order-1 lg:order-none">
                    <CardContent className="p-4">
                        <Board />
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Controls</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <ControlsPanel />
                            <Keypad />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Shortcuts</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground space-y-1">
                            <div>• Numbers 1–9 to fill. 0 / Backspace / Delete clears.</div>
                            <div>• Arrow keys move. Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo.</div>
                            <div>• N = Notes, A = Auto‑notes, H = Hint.</div>
                            <div>• M = Show mistakes, C = Conflicts.</div>
                            <div>• Long‑press a cell (mobile) to toggle Notes mode.</div>
                        </CardContent>
                    </Card>

                    <div className="text-center text-xs text-muted-foreground">
                        Fully responsive. Your progress is saved locally.
                    </div>
                </div>
            </div>
        </div>
    );
}