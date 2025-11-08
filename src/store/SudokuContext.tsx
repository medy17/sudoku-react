'use client';

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    DIGITS,
    Difficulty,
    Grid,
    Notes,
    computeCandidates,
    deepCopyGrid,
    digitCounts,
    emptyGrid,
    emptyNotes,
    equalsGrid,
    generateFullSolution,
    hasConflict,
    hiddenSingle,
    makePuzzle,
    nakedSingle,
    peersOf,
} from '@/lib/sudoku';
import { loadJson, saveJson } from '@/lib/storage';
import { useStopwatch } from '@/hooks/useStopwatch';
import { useToast } from '@/components/ui/use-toast';

export type Settings = {
    noteMode: boolean;
    autoNotes: boolean;
    showConflicts: boolean;
    showMistakes: boolean;
};

export type Selection = { r: number; c: number } | null;

type OpSet = {
    t: 'set';
    r: number;
    c: number;
    prev: number;
    next: number;
    prevNotes: boolean[];
};

type OpNote = {
    t: 'note';
    r: number;
    c: number;
    d: number;
    prev: boolean[];
};

type OpNotesClear = {
    t: 'notesClear';
    r: number;
    c: number;
    prev: boolean[];
};

type OpBulk = {
    t: 'bulk';
    prevGrid: Grid;
    prevNotes: Notes;
    nextGrid: Grid;
    nextNotes: Notes;
};

type Op = OpSet | OpNote | OpNotesClear | OpBulk;

export type SudokuState = {
    puzzle: Grid;
    solution: Grid;
    grid: Grid;
    notes: Notes;
    selected: Selection;
    settings: Settings;
    difficulty: Difficulty;
    mistakes: number;
    undo: Op[];
    redo: Op[];
};

const STORAGE_KEY = 'sudoku-state-v3';

const defaultSettings: Settings = {
    noteMode: false,
    autoNotes: false,
    showConflicts: true,
    showMistakes: false,
};

const defaultState: SudokuState = {
    puzzle: emptyGrid(),
    solution: emptyGrid(),
    grid: emptyGrid(),
    notes: emptyNotes(),
    selected: null,
    settings: defaultSettings,
    difficulty: 'medium',
    mistakes: 0,
    undo: [],
    redo: [],
};

function vibrate(ms = 8) {
    try {
        if (navigator.vibrate) navigator.vibrate(ms);
    } catch {}
}

type Ctx = SudokuState & {
    counts: Record<number, number>;
    timerClock: string;
    timerPaused: boolean;
    select: (r: number, c: number) => void;
    moveSel: (dr: number, dc: number) => void;
    setDigit: (d: number, fromKeypad?: boolean) => void;
    erase: () => void;
    undoAction: () => void;
    redoAction: () => void;
    toggleNoteMode: () => void;
    toggleAutoNotes: () => void;
    toggleShowConflicts: () => void;
    toggleShowMistakes: () => void;
    checkOnce: () => void;
    hint: () => void;
    solveNow: () => void;
    newGame: (diff: Difficulty) => Promise<void>;
    setDifficulty: (d: Difficulty) => void;
    pauseTimer: () => void;
    resumeTimer: () => void;
};

const SudokuContext = createContext<Ctx | null>(null);

export function useSudoku() {
    const ctx = useContext(SudokuContext);
    if (!ctx) throw new Error('SudokuContext missing');
    return ctx;
}

export function SudokuProvider({
                                   children,
                               }: {
    children: React.ReactNode;
}) {
    const [state, setState] = useState<SudokuState>(defaultState);
    const { toast } = useToast();
    const { state: t, start, pause, resume, clock } = useStopwatch();

    const hydratedRef = useRef(false);

    const counts = useMemo(() => digitCounts(state.grid), [state.grid]);

    // Persistence
    useEffect(() => {
        if (hydratedRef.current) {
            const data = {
                puzzle: state.puzzle,
                solution: state.solution,
                grid: state.grid,
                notes: state.notes,
                settings: state.settings,
                difficulty: state.difficulty,
                mistakes: state.mistakes,
                timer: {
                    elapsed: t.elapsedMs,
                    paused: t.paused,
                },
            };
            saveJson(STORAGE_KEY, data);
        }
    }, [state, t.elapsedMs, t.paused]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const data = loadJson(STORAGE_KEY, null as any);
        if (data) {
            setState((s) => ({
                ...s,
                ...data,
                settings: { ...defaultSettings, ...(data.settings || {}) },
            }));
            if (data.timer?.paused) {
                // keep elapsed, paused
            } else {
                // resume
                start(false);
            }
        } else {
            void newGameInternal('medium');
        }
        hydratedRef.current = true;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const save = useCallback(
        (updater: (s: SudokuState) => SudokuState) => {
            setState((s) => updater(s));
        },
        []
    );

    function pushUndo(op: Op) {
        save((s) => ({ ...s, undo: [...s.undo, op], redo: [] }));
    }

    function apply(op: Op, forward = true) {
        save((s) => {
            const next = deepCopyGrid(s.grid);
            const notes: Notes = JSON.parse(JSON.stringify(s.notes));
            if (op.t === 'set') {
                const v = forward ? op.next : op.prev;
                next[op.r][op.c] = v;
                notes[op.r][op.c] = forward
                    ? v !== 0
                        ? Array.from({ length: 10 }, () => false)
                        : op.prevNotes.slice()
                    : op.prevNotes.slice();
            } else if (op.t === 'note') {
                notes[op.r][op.c] = op.prev.slice();
                if (forward) {
                    notes[op.r][op.c][op.d] = !op.prev[op.d];
                }
            } else if (op.t === 'notesClear') {
                notes[op.r][op.c] = forward ? Array.from({ length: 10 }, () => false) : op.prev.slice();
            } else if (op.t === 'bulk') {
                return {
                    ...s,
                    grid: forward ? deepCopyGrid(op.nextGrid) : deepCopyGrid(op.prevGrid),
                    notes: forward ? JSON.parse(JSON.stringify(op.nextNotes)) : JSON.parse(JSON.stringify(op.prevNotes)),
                };
            }
            return { ...s, grid: next, notes };
        });
    }

    function fillAutoNotesInPlace(g: Grid): Notes {
        const cand = computeCandidates(g);
        const nn: Notes = emptyNotes();
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                if (g[r][c] !== 0) continue;
                const arr = Array.from({ length: 10 }, () => false);
                for (const d of cand[r][c]) arr[d] = true;
                nn[r][c] = arr;
            }
        }
        return nn;
    }

    function clearPeerNotes(r: number, c: number, n: number) {
        save((s) => {
            const notes: Notes = JSON.parse(JSON.stringify(s.notes));
            for (const [rr, cc] of peersOf(r, c)) {
                if (s.grid[rr][cc] === 0) notes[rr][cc][n] = false;
            }
            return { ...s, notes };
        });
    }

    const select = useCallback((r: number, c: number) => {
        save((s) => ({ ...s, selected: { r, c } }));
    }, [save]);

    const moveSel = useCallback(
        (dr: number, dc: number) => {
            save((s) => {
                const sel = s.selected || { r: 0, c: 0 };
                const r = Math.max(0, Math.min(8, sel.r + dr));
                const c = Math.max(0, Math.min(8, sel.c + dc));
                return { ...s, selected: { r, c } };
            });
        },
        [save]
    );

    const setDigit = useCallback(
        (d: number, fromKeypad = false) => {
            if (fromKeypad) vibrate();
            setState((s) => {
                if (!s.selected) {
                    toast({ description: 'Select a cell first' });
                    return s;
                }
                const { r, c } = s.selected;
                if (s.puzzle[r][c] !== 0) {
                    toast({ description: 'That cell is fixed' });
                    return s;
                }

                // Notes mode
                if (s.settings.noteMode && s.grid[r][c] === 0) {
                    if (d === 0) {
                        pushUndo({
                            t: 'notesClear',
                            r,
                            c,
                            prev: s.notes[r][c].slice(),
                        });
                        apply({ t: 'notesClear', r, c, prev: s.notes[r][c].slice() });
                        return s;
                    } else {
                        const prev = s.notes[r][c].slice();
                        pushUndo({ t: 'note', r, c, d, prev });
                        apply({ t: 'note', r, c, d, prev });
                        return s;
                    }
                }

                const prevVal = s.grid[r][c];
                const prevNotes = s.notes[r][c].slice();
                if (d === prevVal) return s;

                const op: OpSet = {
                    t: 'set',
                    r,
                    c,
                    prev: prevVal,
                    next: d,
                    prevNotes,
                };
                pushUndo(op);
                apply(op);

                // After apply, we need to adjust notes / auto-notes / mistakes.
                setTimeout(() => {
                    setState((s2) => {
                        let ns = s2;
                        if (d === 0) {
                            if (ns.settings.autoNotes) {
                                ns = { ...ns, notes: fillAutoNotesInPlace(ns.grid) };
                            }
                        } else {
                            const notes = JSON.parse(JSON.stringify(ns.notes));
                            notes[r][c] = Array.from({ length: 10 }, () => false);
                            ns = { ...ns, notes };
                            if (ns.settings.autoNotes) {
                                clearPeerNotes(r, c, d);
                            }
                            if (ns.settings.showMistakes && ns.solution[r][c] !== d) {
                                ns = { ...ns, mistakes: ns.mistakes + 1 };
                                toast({ description: 'Mistake recorded' });
                            }
                        }

                        // Solved?
                        if (equalsGrid(ns.grid, ns.solution)) {
                            pause();
                            toast({ description: 'Solved! Well done' });
                        }
                        return ns;
                    });
                }, 0);

                return s;
            });
        },
        [toast, pause]
    );

    const erase = useCallback(() => setDigit(0, true), [setDigit]);

    const undoAction = useCallback(() => {
        setState((s) => {
            const op = s.undo[s.undo.length - 1];
            if (!op) return s;
            const undo = s.undo.slice(0, -1);
            const redo = [...s.redo, op];
            // apply inverse
            if (op.t === 'set') {
                // inverse handled by apply(forward=false)
                apply(op, false);
            } else if (op.t === 'note') {
                apply(op, false);
            } else if (op.t === 'notesClear') {
                apply(op, false);
            } else if (op.t === 'bulk') {
                apply(op, false);
            }
            return { ...s, undo, redo };
        });
    }, []);

    const redoAction = useCallback(() => {
        setState((s) => {
            const op = s.redo[s.redo.length - 1];
            if (!op) return s;
            const redo = s.redo.slice(0, -1);
            const undo = [...s.undo, op];
            apply(op, true);
            return { ...s, undo, redo };
        });
    }, []);

    const toggleNoteMode = useCallback(() => {
        save((s) => ({
            ...s,
            settings: { ...s.settings, noteMode: !s.settings.noteMode },
        }));
    }, [save]);

    const toggleAutoNotes = useCallback(() => {
        save((s) => {
            const next = {
                ...s,
                settings: { ...s.settings, autoNotes: !s.settings.autoNotes },
            };
            if (next.settings.autoNotes) {
                return { ...next, notes: fillAutoNotesInPlace(next.grid) };
            }
            return next;
        });
    }, [save]);

    const toggleShowConflicts = useCallback(() => {
        save((s) => ({
            ...s,
            settings: {
                ...s.settings,
                showConflicts: !s.settings.showConflicts,
            },
        }));
    }, [save]);

    const toggleShowMistakes = useCallback(() => {
        save((s) => ({
            ...s,
            settings: {
                ...s.settings,
                showMistakes: !s.settings.showMistakes,
            },
        }));
    }, [save]);

    const checkOnce = useCallback(() => {
        setState((s) => ({
            ...s,
            settings: { ...s.settings, showMistakes: true },
        }));
        toast({ description: 'Highlighted incorrect entries' });
        setTimeout(() => {
            setState((s) => ({
                ...s,
                settings: { ...s.settings, showMistakes: false },
            }));
        }, 1300);
    }, [toast]);

    const hint = useCallback(() => {
        const step = nakedSingle(state.grid) || hiddenSingle(state.grid);
        if (!step) {
            toast({ description: 'No simple hints available' });
            return;
        }
        const { r, c, n, type } = step;
        select(r, c);
        setDigit(n, true);
        toast({ description: `${type}: r${r + 1} c${c + 1} is ${n}` });
    }, [state.grid, select, setDigit, toast]);

    const solveNow = useCallback(() => {
        const op: OpBulk = {
            t: 'bulk',
            prevGrid: deepCopyGrid(state.grid),
            prevNotes: JSON.parse(JSON.stringify(state.notes)),
            nextGrid: deepCopyGrid(state.solution),
            nextNotes: emptyNotes(),
        };
        pushUndo(op);
        apply(op, true);
        pause();
        toast({ description: 'Solved for you' });
    }, [state.grid, state.notes, state.solution, pause, toast]);

    const setDifficulty = useCallback((d: Difficulty) => {
        save((s) => ({ ...s, difficulty: d }));
    }, [save]);

    async function newGameInternal(diff: Difficulty) {
        const solution = generateFullSolution();
        const puzzle = makePuzzle(solution, diff);
        setState((s) => ({
            ...s,
            puzzle: deepCopyGrid(puzzle),
            solution: deepCopyGrid(solution),
            grid: deepCopyGrid(puzzle),
            notes: s.settings.autoNotes
                ? fillAutoNotesInPlace(puzzle)
                : emptyNotes(),
            selected: null,
            mistakes: 0,
            undo: [],
            redo: [],
            difficulty: diff,
        }));
        start(true);
    }

    const newGame = useCallback(async (diff: Difficulty) => {
        await newGameInternal(diff);
    }, []);

    const pauseTimer = useCallback(() => {
        pause();
    }, [pause]);

    const resumeTimer = useCallback(() => {
        resume();
    }, [resume]);

    const ctx: Ctx = {
        ...state,
        counts,
        timerClock: clock,
        timerPaused: t.paused,
        select,
        moveSel,
        setDigit,
        erase,
        undoAction,
        redoAction,
        toggleNoteMode,
        toggleAutoNotes,
        toggleShowConflicts,
        toggleShowMistakes,
        checkOnce,
        hint,
        solveNow,
        newGame,
        setDifficulty,
        pauseTimer,
        resumeTimer,
    };

    return (
        <SudokuContext.Provider value={ctx}>
            {children}
        </SudokuContext.Provider>
    );
}

// Helpers exported for UI logic
export function cellClasses(
    s: SudokuState,
    r: number,
    c: number
): {
    selected: boolean;
    highlight: boolean;
    same: boolean;
    conflict: boolean;
    wrong: boolean;
    given: boolean;
} {
    const given = s.puzzle[r][c] !== 0;
    const val = s.grid[r][c];

    const selected =
        !!s.selected && s.selected.r === r && s.selected.c === c;

    const sel = s.selected;
    const sameRow = sel && sel.r === r;
    const sameCol = sel && sel.c === c;
    const sameBox =
        sel &&
        Math.floor(sel.r / 3) === Math.floor(r / 3) &&
        Math.floor(sel.c / 3) === Math.floor(c / 3);
    const highlight = !!(sel && (sameRow || sameCol || sameBox) && !selected);

    let same = false;
    if (sel) {
        const selVal = s.grid[sel.r][sel.c];
        if (selVal !== 0 && val === selVal) same = true;
    }

    const conflict =
        s.settings.showConflicts && val !== 0 && hasConflict(s.grid, r, c);

    const wrong =
        val !== 0 &&
        s.settings.showMistakes &&
        !given &&
        s.solution &&
        s.solution[r][c] !== val;

    return { selected, highlight, same, conflict, wrong, given };
}