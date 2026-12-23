import {clamp, expire, lerp, pickWord, randomBetween} from './common';

// Ninja Word Strike: words are thrown up from below and fall back down in
// arcs. Type a word to slice it; chain slices for a multiplier. Bombs are
// thrown too: slice one (by typing it) and you lose a life, so let it fall.

export const NINJA_RULES = {
    duration: 60,
    lives: 3,
    maxMultiplier: 5,
    maxOnScreen: 6,
    floor: 108,
    popLife: 700,
    slashLife: 320,
};

export const NINJA_WORDS = [
    'ninja', 'strike', 'shadow', 'blade', 'swift', 'stealth', 'warrior',
    'dragon', 'attack', 'honor', 'samurai', 'combat', 'spirit', 'focus',
    'master', 'shuriken', 'silent', 'agility', 'power', 'skill',
    'phantom', 'thunder', 'legend',
];

export const BOMB_WORDS = ['bomb', 'fuse', 'boom', 'blast', 'spark'];

// `pace` slows the whole game down (1 = normal). Small screens use a larger
// value because the player types on a touch keyboard.
export function createNinja({pace = 1} = {}) {
    return {
        pace,
        items: [],
        slashes: [],
        pops: [],
        score: 0,
        destroyed: 0,
        combo: 0,
        bestCombo: 0,
        lives: NINJA_RULES.lives,
        timeLeft: NINJA_RULES.duration,
        elapsed: 0,
        spawnClock: 600,
        missTick: 0,
        bombsHit: 0,
        seq: 0,
        finished: null,
    };
}

// Height of the throw in percent of the play area. It follows a parabola:
// up from the floor, an apex at `rise`, and back down after `flight` seconds.
export function itemPosition(item, now) {
    const t = clamp((now - item.born) / 1000 / item.flight, 0, 1.2);

    return {
        x: item.x0 + item.vx * t * item.flight,
        y: NINJA_RULES.floor - 4 * item.rise * t * (1 - t),
    };
}

function launch(state, random = Math.random) {
    const bombAllowed = state.elapsed > 8000 && !state.items.some((item) => item.bomb);
    const bomb = bombAllowed && random() < 0.22;
    const pool = bomb ? BOMB_WORDS : NINJA_WORDS;
    const text = pickWord(pool, state.items.map((item) => item.text), random);

    state.seq += 1;

    const item = {
        id: state.seq,
        text,
        bomb,
        born: state.elapsed,
        flight: (randomBetween(2.3, 3.0) - Math.min(0.6, state.elapsed / 100000)) * state.pace,
        rise: randomBetween(62, 84),
        x0: randomBetween(24, 76),
        vx: randomBetween(-8, 8),
        x: 50,
        y: NINJA_RULES.floor,
    };

    Object.assign(item, itemPosition(item, state.elapsed));
    state.items.push(item);
}

// Fewer words at once when the game is slowed down for a small screen.
const maxOnScreen = (state) => (state.pace >= 1.3 ? 4 : NINJA_RULES.maxOnScreen);

export function tickNinja(state, dt) {
    if (state.finished) return;

    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt / 1000);

    const fallen = [];

    for (const item of state.items) {
        Object.assign(item, itemPosition(item, state.elapsed));

        if (state.elapsed - item.born >= item.flight * 1000) fallen.push(item);
    }

    if (fallen.length) {
        state.items = state.items.filter((item) => !fallen.includes(item));

        // A bomb you let fall is safe; a word you let fall costs a life.
        const dropped = fallen.filter((item) => !item.bomb).length;

        if (dropped) {
            state.lives = Math.max(0, state.lives - dropped);
            state.combo = 0;
            state.missTick += 1;
        }
    }

    state.spawnClock += dt;

    const progress = clamp(state.elapsed / (NINJA_RULES.duration * 1000), 0, 1);

    if (state.spawnClock >= lerp(1500, 850, progress) * state.pace
        && state.items.length < maxOnScreen(state)) {
        launch(state);

        // Later in the run, sometimes throw a pair.
        if (state.pace < 1.3 && progress > 0.4 && state.items.length < maxOnScreen(state) - 1 && Math.random() < 0.35) {
            launch(state);
        }

        state.spawnClock = 0;
    }

    state.slashes = expire(state.slashes, state.elapsed, NINJA_RULES.slashLife);
    state.pops = expire(state.pops, state.elapsed, NINJA_RULES.popLife);

    if (state.lives <= 0) state.finished = 'resource';
    else if (state.timeLeft <= 0) state.finished = 'time';
}

export const multiplierOf = (combo) => Math.min(NINJA_RULES.maxMultiplier, combo + 1);

export function typeNinja(state, value) {
    const item = state.items.find((entry) => entry.text === value);

    if (!item) return null;

    state.items = state.items.filter((entry) => entry.id !== item.id);
    state.seq += 1;
    state.slashes.push({
        id: `slash-${state.seq}`,
        x: item.x,
        y: item.y,
        angle: Math.round(randomBetween(-35, 35)),
        bomb: item.bomb,
        at: state.elapsed,
    });

    if (item.bomb) {
        state.lives = Math.max(0, state.lives - 1);
        state.combo = 0;
        state.bombsHit += 1;
        state.missTick += 1;
        state.pops.push({id: `pop-${state.seq}`, text: 'BOOM', x: item.x, y: item.y, at: state.elapsed, bad: true});

        return {word: item, good: false};
    }

    const points = item.text.length * 10 * multiplierOf(state.combo);

    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.score += points;
    state.destroyed += 1;
    state.pops.push({id: `pop-${state.seq}`, text: `+${points}`, x: item.x, y: item.y, at: state.elapsed});

    return {word: item, good: true};
}
