import {clamp, lerp, pickWord} from './common';

// Word Survival: a tower of words. New blocks land on top of the stack every
// couple of seconds. Type a block's word to remove it. If the stack reaches
// the ceiling the tower falls. Hold it for three minutes to win.

export const TOWER_RULES = {
    maxRows: 8,
    warnAt: 6,
    duration: 180,
    rushEvery: 20000,
};

export const TOWER_WORDS = [
    'react', 'java', 'code', 'speed', 'keyboard', 'developer', 'function',
    'array', 'object', 'logic', 'python', 'database', 'variable', 'method',
    'server', 'browser', 'frontend', 'backend', 'algorithm', 'debug',
    'computer', 'program', 'design', 'network', 'compile', 'string', 'loop',
];

export function createTower() {
    return {
        // Index 0 is the bottom block.
        stack: [],
        pops: [],
        score: 0,
        destroyed: 0,
        combo: 0,
        bestCombo: 0,
        elapsed: 0,
        timeLeft: TOWER_RULES.duration,
        spawnClock: 1200,
        rushClock: 0,
        missTick: 0,
        seq: 0,
        peak: 0,
        finished: null,
    };
}

function drop(state, random = Math.random) {
    const text = pickWord(TOWER_WORDS, state.stack.map((block) => block.text), random);

    state.seq += 1;
    state.stack.push({id: state.seq, text});
    state.peak = Math.max(state.peak, state.stack.length);
}

export function tickTower(state, dt) {
    if (state.finished) return;

    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt / 1000);
    state.spawnClock += dt;
    state.rushClock += dt;

    const progress = clamp(state.elapsed / 120000, 0, 1);
    const gap = lerp(2900, 1250, progress);

    if (state.spawnClock >= gap) {
        drop(state);
        state.spawnClock = 0;
    }

    // Every twenty seconds a rush drops two extra blocks at once.
    if (state.rushClock >= TOWER_RULES.rushEvery) {
        drop(state);
        drop(state);
        state.rushClock = 0;
        state.missTick += 1;
    }

    state.pops = state.pops.filter((pop) => state.elapsed - pop.at < 700);

    if (state.stack.length >= TOWER_RULES.maxRows) state.finished = 'resource';
    else if (state.timeLeft <= 0) state.finished = 'time';
}

export function typeTower(state, value) {
    const index = state.stack.findIndex((block) => block.text === value);

    if (index === -1) return null;

    const [block] = state.stack.splice(index, 1);

    // Clearing a tall tower is worth more.
    const height = state.stack.length + 1;
    const bonus = height >= TOWER_RULES.warnAt ? 2 : 1;
    const points = block.text.length * 10 * bonus;

    state.score += points;
    state.destroyed += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.seq += 1;
    state.pops.push({id: `pop-${state.seq}`, text: `+${points}`, row: index, at: state.elapsed});

    return {word: block, good: true};
}
