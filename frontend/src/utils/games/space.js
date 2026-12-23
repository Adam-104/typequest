import {clamp, expire, lerp, pickWord, randomBetween} from './common';

// Space Mission: a shooter. Enemies come down five columns toward your
// ship, typing a name fires the laser, and every few kills a boss arrives.
// Destroy three bosses to finish the mission; if the hull hits zero you lose.

export const SPACE_RULES = {
    columns: [12, 31, 50, 69, 88],
    hull: 100,
    missCost: 15,
    bossCost: 45,
    repair: 3,
    killsPerBoss: 8,
    bosses: 3,
    landAt: 82,
    shotLife: 260,
    popLife: 700,
};

export const SPACE_WORDS = [
    'orbit', 'comet', 'galaxy', 'planet', 'rocket', 'cosmos', 'meteor',
    'lunar', 'solar', 'nebula', 'gravity', 'eclipse', 'mission', 'launch',
    'stardust', 'mars', 'venus', 'jupiter', 'pulsar', 'quasar', 'saturn',
    'photon', 'module', 'thruster',
];

export const BOSS_WORDS = ['constellation', 'supernova', 'interstellar', 'hyperspace'];

export function createSpace() {
    return {
        enemies: [],
        shots: [],
        pops: [],
        score: 0,
        destroyed: 0,
        combo: 0,
        bestCombo: 0,
        hull: SPACE_RULES.hull,
        wave: 1,
        bossesDown: 0,
        nextBossAt: SPACE_RULES.killsPerBoss,
        elapsed: 0,
        spawnClock: 900,
        missTick: 0,
        seq: 0,
        finished: null,
    };
}

const hasBoss = (state) => state.enemies.some((enemy) => enemy.boss);

function spawn(state, random = Math.random) {
    const boss = !hasBoss(state) && state.destroyed >= state.nextBossAt;
    const pool = boss ? BOSS_WORDS : SPACE_WORDS;
    const text = pickWord(pool, state.enemies.map((enemy) => enemy.text), random);

    // A column with nothing near the top, so ships do not stack up.
    const free = SPACE_RULES.columns.filter(
        (x) => !state.enemies.some((enemy) => enemy.x === x && enemy.y < 28),
    );
    const columns = free.length ? free : SPACE_RULES.columns;

    state.seq += 1;
    state.enemies.push({
        id: state.seq,
        text,
        boss,
        x: boss ? 50 : columns[Math.floor(random() * columns.length)],
        y: -6,
        k: boss ? 0.45 : randomBetween(0.92, 1.08),
    });
}

export function tickSpace(state, dt) {
    if (state.finished) return;

    state.elapsed += dt;

    const speed = 4.8 + state.wave * 1.1 + Math.min(2.5, state.elapsed / 40000);

    for (const enemy of state.enemies) enemy.y += speed * enemy.k * (dt / 1000);

    const landed = state.enemies.filter((enemy) => enemy.y >= SPACE_RULES.landAt);

    if (landed.length) {
        state.enemies = state.enemies.filter((enemy) => enemy.y < SPACE_RULES.landAt);
        state.combo = 0;
        state.missTick += 1;

        for (const enemy of landed) {
            state.hull -= enemy.boss ? SPACE_RULES.bossCost : SPACE_RULES.missCost;
        }

        state.hull = Math.max(0, state.hull);
    }

    state.spawnClock += dt;

    const gap = lerp(1900, 1100, clamp(state.elapsed / 90000, 0, 1)) - state.wave * 90;
    const cap = 4 + Math.min(2, state.wave - 1);
    const bossDue = !hasBoss(state) && state.destroyed >= state.nextBossAt;

    if (state.spawnClock >= gap && (state.enemies.length < cap || bossDue)) {
        spawn(state);
        state.spawnClock = 0;
    }

    state.shots = expire(state.shots, state.elapsed, SPACE_RULES.shotLife);
    state.pops = expire(state.pops, state.elapsed, SPACE_RULES.popLife);

    if (state.hull <= 0) state.finished = 'resource';
    else if (state.bossesDown >= SPACE_RULES.bosses) state.finished = 'complete';
}

// Typing the whole name fires the laser. Returns what was hit, or null.
export function typeSpace(state, value) {
    const enemy = state.enemies.find((item) => item.text === value);

    if (!enemy) return null;

    state.enemies = state.enemies.filter((item) => item.id !== enemy.id);

    const points = enemy.text.length * 10 * (enemy.boss ? 5 : 1);

    state.score += points;
    state.destroyed += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.hull = Math.min(SPACE_RULES.hull, state.hull + SPACE_RULES.repair);

    state.seq += 1;
    state.shots.push({id: `shot-${state.seq}`, x: enemy.x, y: enemy.y, at: state.elapsed});
    state.pops.push({id: `pop-${state.seq}`, text: `+${points}`, x: enemy.x, y: enemy.y, at: state.elapsed});

    if (enemy.boss) {
        state.bossesDown += 1;
        state.wave += 1;
        state.nextBossAt = state.destroyed + SPACE_RULES.killsPerBoss;
    }

    return {word: enemy, good: true};
}
