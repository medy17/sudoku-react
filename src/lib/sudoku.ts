export const SIZE = 9;
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type Grid = number[][];
export type Notes = boolean[][][]; // [r][c][d] where d in 0..9; index 0 unused

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export function deepCopyGrid(g: Grid): Grid {
    return g.map((row) => row.slice());
}

export function emptyGrid(): Grid {
    return Array.from({ length: SIZE }, () =>
        Array.from({ length: SIZE }, () => 0)
    );
}

export function emptyNotes(): Notes {
    return Array.from({ length: SIZE }, () =>
        Array.from({ length: SIZE }, () =>
            Array.from({ length: 10 }, () => false)
        )
    );
}

export function equalsGrid(a: Grid, b: Grid): boolean {
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (a[r][c] !== b[r][c]) return false;
        }
    }
    return true;
}

export function shuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

export function peersOf(r: number, c: number): Array<[number, number]> {
    const peers = new Set<string>();
    for (let i = 0; i < SIZE; i++) {
        peers.add(`${r},${i}`);
        peers.add(`${i},${c}`);
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = 0; rr < 3; rr++) {
        for (let cc = 0; cc < 3; cc++) {
            peers.add(`${br + rr},${bc + cc}`);
        }
    }
    peers.delete(`${r},${c}`);
    return Array.from(peers).map((s) => s.split(',').map(Number) as [number, number]);
}

export function isSafe(grid: Grid, r: number, c: number, n: number): boolean {
    for (let i = 0; i < SIZE; i++) {
        if (grid[r][i] === n || grid[i][c] === n) return false;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = 0; rr < 3; rr++) {
        for (let cc = 0; cc < 3; cc++) {
            if (grid[br + rr][bc + cc] === n) return false;
        }
    }
    return true;
}

function findEmptyCellMRV(grid: Grid): [number, number] | null {
    let best: [number, number] | null = null;
    let bestCount = 10;
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c] !== 0) continue;
            let count = 0;
            for (let d = 1; d <= 9; d++) {
                if (isSafe(grid, r, c, d)) count++;
            }
            if (count < bestCount) {
                bestCount = count;
                best = [r, c];
                if (count === 1) return best;
            }
        }
    }
    return best;
}

export function solveCount(grid: Grid, limit = 2): number {
    const g = deepCopyGrid(grid);
    let solutions = 0;

    function dfs() {
        if (solutions >= limit) return;
        const cell = findEmptyCellMRV(g);
        if (!cell) {
            solutions++;
            return;
        }
        const [r, c] = cell;
        const nums: number[] = [];
        for (let d = 1; d <= 9; d++) {
            if (isSafe(g, r, c, d)) nums.push(d);
        }
        for (const n of nums) {
            g[r][c] = n;
            dfs();
            if (solutions >= limit) return;
            g[r][c] = 0;
        }
    }

    dfs();
    return solutions;
}

export function solveOne(grid: Grid): Grid | null {
    const g = deepCopyGrid(grid);

    function backtrack(): boolean {
        const cell = findEmptyCellMRV(g);
        if (!cell) return true;
        const [r, c] = cell;
        const nums: number[] = [];
        for (let d = 1; d <= 9; d++) {
            if (isSafe(g, r, c, d)) nums.push(d);
        }
        for (const n of nums) {
            g[r][c] = n;
            if (backtrack()) return true;
            g[r][c] = 0;
        }
        return false;
    }

    return backtrack() ? g : null;
}

export function generateFullSolution(): Grid {
    const grid = emptyGrid();

    function fill(): boolean {
        const cell = findEmptyCellMRV(grid);
        if (!cell) return true;
        const [r, c] = cell;
        const nums = shuffle([...DIGITS]);
        for (const n of nums) {
            if (isSafe(grid, r, c, n)) {
                grid[r][c] = n;
                if (fill()) return true;
                grid[r][c] = 0;
            }
        }
        return false;
    }

    fill();
    return grid;
}

function countClues(grid: Grid): number {
    let cnt = 0;
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c] !== 0) cnt++;
        }
    }
    return cnt;
}

function pairsSymmetrical(): Array<[[number, number], [number, number]]> {
    const pairs: Array<[[number, number], [number, number]]> = [];
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const r2 = SIZE - 1 - r;
            const c2 = SIZE - 1 - c;
            if (r > r2) continue;
            if (r === r2 && c > c2) continue;
            pairs.push([[r, c], [r2, c2]]);
        }
    }
    return shuffle(pairs);
}

export function difficultyTarget(diff: Difficulty): number {
    switch (diff) {
        case 'easy':
            return 40;
        case 'medium':
            return 32;
        case 'hard':
            return 26;
        case 'expert':
            return 22;
        default:
            return 32;
    }
}

export function makePuzzle(solution: Grid, diff: Difficulty): Grid {
    const targetClues = difficultyTarget(diff);
    const puzzle = deepCopyGrid(solution);
    const pairs = pairsSymmetrical();

    let clues = countClues(puzzle);
    for (const [[r1, c1], [r2, c2]] of pairs) {
        if (clues <= targetClues) break;
        const prev1 = puzzle[r1][c1];
        const prev2 = puzzle[r2][c2];
        if (prev1 === 0 && prev2 === 0) continue;

        puzzle[r1][c1] = 0;
        if (!(r1 === r2 && c1 === c2)) puzzle[r2][c2] = 0;

        const solutions = solveCount(puzzle, 2);
        if (solutions !== 1) {
            puzzle[r1][c1] = prev1;
            if (!(r1 === r2 && c1 === c2)) puzzle[r2][c2] = prev2;
        } else {
            clues = countClues(puzzle);
        }
    }

    return puzzle;
}

export function computeCandidates(grid: Grid): number[][][] {
    const cand = Array.from({ length: SIZE }, () =>
        Array.from({ length: SIZE }, () => [] as number[])
    );
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c] !== 0) continue;
            for (let d = 1; d <= 9; d++) {
                if (isSafe(grid, r, c, d)) cand[r][c].push(d);
            }
        }
    }
    return cand;
}

export type HintStep =
    | { r: number; c: number; n: number; type: 'Naked single' }
    | {
    r: number;
    c: number;
    n: number;
    type: 'Hidden single (row)' | 'Hidden single (col)' | 'Hidden single (box)';
};

export function nakedSingle(grid: Grid): HintStep | null {
    const cand = computeCandidates(grid);
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            if (grid[r][c] === 0 && cand[r][c].length === 1) {
                return { r, c, n: cand[r][c][0], type: 'Naked single' };
            }
        }
    }
    return null;
}

export function hiddenSingle(grid: Grid): HintStep | null {
    const cand = computeCandidates(grid);

    for (let r = 0; r < SIZE; r++) {
        for (let d = 1; d <= 9; d++) {
            const spots: Array<[number, number]> = [];
            for (let c = 0; c < SIZE; c++) {
                if (grid[r][c] === 0 && cand[r][c].includes(d)) spots.push([r, c]);
            }
            if (spots.length === 1) {
                const [rr, cc] = spots[0];
                return { r: rr, c: cc, n: d, type: 'Hidden single (row)' };
            }
        }
    }

    for (let c = 0; c < SIZE; c++) {
        for (let d = 1; d <= 9; d++) {
            const spots: Array<[number, number]> = [];
            for (let r = 0; r < SIZE; r++) {
                if (grid[r][c] === 0 && cand[r][c].includes(d)) spots.push([r, c]);
            }
            if (spots.length === 1) {
                const [rr, cc] = spots[0];
                return { r: rr, c: cc, n: d, type: 'Hidden single (col)' };
            }
        }
    }

    for (let br = 0; br < 3; br++) {
        for (let bc = 0; bc < 3; bc++) {
            for (let d = 1; d <= 9; d++) {
                const spots: Array<[number, number]> = [];
                for (let rr = 0; rr < 3; rr++) {
                    for (let cc = 0; cc < 3; cc++) {
                        const r = br * 3 + rr;
                        const c = bc * 3 + cc;
                        if (grid[r][c] === 0 && cand[r][c].includes(d)) {
                            spots.push([r, c]);
                        }
                    }
                }
                if (spots.length === 1) {
                    const [rr, cc] = spots[0];
                    return { r: rr, c: cc, n: d, type: 'Hidden single (box)' };
                }
            }
        }
    }
    return null;
}

export function hasConflict(
    grid: Grid,
    r: number,
    c: number
): boolean {
    const v = grid[r][c];
    if (v === 0) return false;
    for (let i = 0; i < SIZE; i++) {
        if (i !== c && grid[r][i] === v) return true;
        if (i !== r && grid[i][c] === v) return true;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = 0; rr < 3; rr++) {
        for (let cc = 0; cc < 3; cc++) {
            const R = br + rr;
            const C = bc + cc;
            if ((R !== r || C !== c) && grid[R][C] === v) return true;
        }
    }
    return false;
}

export function digitCounts(grid: Grid): Record<number, number> {
    const map: Record<number, number> = {};
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const v = grid[r][c];
            if (v) map[v] = (map[v] || 0) + 1;
        }
    }
    return map;
}