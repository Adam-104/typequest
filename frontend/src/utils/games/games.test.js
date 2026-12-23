import {describe, expect, it} from 'vitest';

import {pickWord, targetOf} from './common';
import {createNinja, itemPosition, multiplierOf, tickNinja, typeNinja, NINJA_RULES} from './ninja';
import {createRace, noteStreak, placeOf, standings, tickRace} from './race';
import {SPACE_RULES, createSpace, tickSpace, typeSpace} from './space';
import {TOWER_RULES, createTower, tickTower, typeTower} from './tower';

describe('common', () => {
    it('avoids first letters already on screen', () => {
        const word = pickWord(['apple', 'avocado', 'berry'], ['apple'], () => 0);

        expect(word).toBe('berry');
    });

    it('finds the target a prefix points at', () => {
        const words = [{id: 1, text: 'orbit'}, {id: 2, text: 'comet'}];

        expect(targetOf(words, 'co').id).toBe(2);
        expect(targetOf(words, 'zz')).toBeNull();
        expect(targetOf(words, '')).toBeNull();
    });
});

describe('space', () => {
    function withEnemy(overrides = {}) {
        const state = createSpace();

        state.enemies.push({id: 1, text: 'orbit', boss: false, x: 50, y: 10, k: 1, ...overrides});

        return state;
    }

    it('destroys an enemy, scores it and repairs the hull', () => {
        const state = withEnemy();

        state.hull = 80;

        expect(typeSpace(state, 'orbit').good).toBe(true);
        expect(state.score).toBe(50);
        expect(state.hull).toBe(83);
        expect(state.shots).toHaveLength(1);
        expect(state.enemies).toHaveLength(0);
    });

    it('ignores a name that is not on screen', () => {
        expect(typeSpace(withEnemy(), 'comet')).toBeNull();
    });

    it('costs hull when a ship lands and ends the game at zero', () => {
        const state = withEnemy({y: SPACE_RULES.landAt});

        tickSpace(state, 50);

        expect(state.hull).toBe(SPACE_RULES.hull - SPACE_RULES.missCost);
        expect(state.missTick).toBe(1);

        state.hull = 10;
        state.enemies.push({id: 9, text: 'comet', boss: false, x: 12, y: SPACE_RULES.landAt, k: 1});
        tickSpace(state, 50);

        expect(state.finished).toBe('resource');
    });

    it('a landed boss hurts far more than a ship', () => {
        const state = withEnemy({boss: true, y: SPACE_RULES.landAt});

        tickSpace(state, 50);

        expect(state.hull).toBe(SPACE_RULES.hull - SPACE_RULES.bossCost);
    });

    it('sends a boss after enough kills and wins after three', () => {
        const state = createSpace();

        state.destroyed = SPACE_RULES.killsPerBoss;
        state.spawnClock = 99999;
        tickSpace(state, 50);

        const boss = state.enemies.find((enemy) => enemy.boss);

        expect(boss).toBeTruthy();

        state.bossesDown = SPACE_RULES.bosses - 1;
        typeSpace(state, boss.text);
        tickSpace(state, 50);

        expect(state.bossesDown).toBe(SPACE_RULES.bosses);
        expect(state.finished).toBe('complete');
    });
});

describe('ninja', () => {
    function withItem(overrides = {}) {
        const state = createNinja();

        state.items.push({
            id: 1, text: 'ninja', bomb: false, born: 0, flight: 2.5, rise: 70, x0: 50, vx: 0, x: 50, y: 40, ...overrides,
        });

        return state;
    }

    it('throws up and comes back down to the floor', () => {
        const item = {born: 0, flight: 2, rise: 80, x0: 50, vx: 0};

        expect(itemPosition(item, 0).y).toBe(NINJA_RULES.floor);
        expect(itemPosition(item, 1000).y).toBe(NINJA_RULES.floor - 80);
        expect(itemPosition(item, 2000).y).toBe(NINJA_RULES.floor);
    });

    it('builds a chain multiplier up to the cap', () => {
        expect(multiplierOf(0)).toBe(1);
        expect(multiplierOf(3)).toBe(4);
        expect(multiplierOf(40)).toBe(NINJA_RULES.maxMultiplier);
    });

    it('slices a word for points and raises the chain', () => {
        const state = withItem();

        expect(typeNinja(state, 'ninja').good).toBe(true);
        expect(state.score).toBe(50);
        expect(state.combo).toBe(1);
        expect(state.slashes).toHaveLength(1);
    });

    it('costs a life to slice a bomb', () => {
        const state = withItem({text: 'bomb', bomb: true});

        state.combo = 3;

        expect(typeNinja(state, 'bomb').good).toBe(false);
        expect(state.lives).toBe(NINJA_RULES.lives - 1);
        expect(state.combo).toBe(0);
        expect(state.score).toBe(0);
    });

    it('a fallen word costs a life but a fallen bomb is safe', () => {
        const state = withItem({flight: 0.01});

        state.items.push({
            id: 2, text: 'bomb', bomb: true, born: 0, flight: 0.01, rise: 70, x0: 50, vx: 0, x: 50, y: 40,
        });
        state.spawnClock = -99999;
        tickNinja(state, 100);

        expect(state.lives).toBe(NINJA_RULES.lives - 1);
        expect(state.items).toHaveLength(0);
    });

    it('a slower pace gives longer flights and fewer words at once', () => {
        const normal = createNinja();
        const slow = createNinja({pace: 1.6});

        normal.spawnClock = 99999;
        slow.spawnClock = 99999;
        tickNinja(normal, 50);
        tickNinja(slow, 50);

        expect(slow.items[0].flight).toBeGreaterThan(normal.items[0].flight);

        for (let index = 0; index < 20; index += 1) {
            slow.spawnClock = 99999;
            tickNinja(slow, 1);
        }

        expect(slow.items.length).toBeLessThanOrEqual(4);
    });

    it('ends when the lives run out', () => {
        const state = withItem({flight: 0.01});

        state.lives = 1;
        state.spawnClock = -99999;
        tickNinja(state, 100);

        expect(state.finished).toBe('resource');
    });
});

describe('tower', () => {
    it('adds a block over time and removes a typed one', () => {
        const state = createTower();

        state.spawnClock = 99999;
        tickTower(state, 50);

        expect(state.stack).toHaveLength(1);

        const word = state.stack[0].text;

        expect(typeTower(state, word).good).toBe(true);
        expect(state.stack).toHaveLength(0);
        expect(state.score).toBe(word.length * 10);
    });

    it('pays double for clearing a tall tower', () => {
        const state = createTower();

        for (let index = 0; index < TOWER_RULES.warnAt; index += 1) {
            state.stack.push({id: index + 1, text: ['alpha', 'bravo', 'delta', 'echo', 'foxtrot', 'golf'][index]});
        }

        typeTower(state, 'echo');

        expect(state.score).toBe(4 * 10 * 2);
    });

    it('falls when the stack reaches the ceiling', () => {
        const state = createTower();

        for (let index = 0; index < TOWER_RULES.maxRows; index += 1) {
            state.stack.push({id: index + 1, text: `word${index}`});
        }

        tickTower(state, 50);

        expect(state.finished).toBe('resource');
    });

    it('is held when the clock runs out', () => {
        const state = createTower();

        state.timeLeft = 0.01;
        tickTower(state, 100);

        expect(state.finished).toBe('time');
    });
});

describe('race', () => {
    it('moves rivals at different speeds and finishes them at 100', () => {
        const race = createRace(() => 0.5);

        tickRace(race, 10000, 1);

        const [comet, , turbo] = race.cars;

        expect(turbo.position).toBeGreaterThan(comet.position);

        tickRace(race, 200000, 1);

        expect(race.cars.every((car) => car.finishedAt !== null && car.position === 100)).toBe(true);
    });

    it('fires nitro every twenty correct letters and slows the rivals', () => {
        const race = createRace(() => 0.5);
        const normal = createRace(() => 0.5);

        expect(noteStreak(race, 19)).toBe(false);
        expect(noteStreak(race, 20)).toBe(true);
        expect(race.nitros).toBe(1);

        tickRace(race, 1000, 1);
        tickRace(normal, 1000, 1);

        expect(race.cars[0].position).toBeLessThan(normal.cars[0].position);
    });

    it('places you after the rivals that finished first', () => {
        const race = createRace(() => 0.5);

        race.cars[0].finishedAt = 1000;
        race.cars[1].finishedAt = 2000;

        expect(placeOf(race, 500)).toBe(1);
        expect(placeOf(race, 1500)).toBe(2);
        expect(placeOf(race, 9000)).toBe(3);
    });

    it('ranks the cars by position', () => {
        const race = createRace(() => 0.5);

        race.cars[2].position = 80;

        expect(standings(race, 50)[0].id).toBe('turbo');
    });
});
