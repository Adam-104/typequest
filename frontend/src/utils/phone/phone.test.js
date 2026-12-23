import {describe, expect, it} from 'vitest';

import {FINGERS, LEVELS, fingerOf, fingerLabel, nextKey, poolForStreak} from './keyboard';
import {accuracyOf, buildPayload, createTally, hit, miss, multiplierOf, wpmOf} from './tally';
import {BUILDER_WORDS, QUICK_WORDS, quickRound, scramble, shuffle} from './words';

describe('keyboard', () => {
    it('gives every letter to exactly one finger', () => {
        const owners = {};

        for (const [id, finger] of Object.entries(FINGERS)) {
            for (const key of finger.keys) {
                expect(owners[key]).toBeUndefined();
                owners[key] = id;
            }
        }

        expect(Object.keys(owners).sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    });

    it('knows the home row fingers', () => {
        expect(fingerOf('a')).toBe('left-pinky');
        expect(fingerOf('j')).toBe('right-index');
        expect(fingerLabel('f')).toBe('Left index finger');
        expect(fingerOf('1')).toBeNull();
    });

    it('widens the letter pool as the streak grows', () => {
        expect(poolForStreak(0)).toBe(LEVELS.home.keys);
        expect(poolForStreak(6).length).toBeGreaterThan(LEVELS.home.keys.length);
        expect(poolForStreak(12)).toBe(LEVELS.all.keys);
    });

    it('never repeats the previous key', () => {
        for (let index = 0; index < 50; index += 1) {
            expect(nextKey('ab', 'a')).toBe('b');
        }
    });
});

describe('tally', () => {
    it('scores hits and builds a multiplier from the streak', () => {
        const tally = createTally();

        for (let index = 0; index < 5; index += 1) hit(tally);

        expect(tally.correct).toBe(5);
        expect(tally.score).toBe(50);
        expect(multiplierOf(5)).toBe(2);

        hit(tally);

        expect(tally.score).toBe(70);
    });

    it('a miss breaks the streak and lowers accuracy', () => {
        const tally = createTally();

        hit(tally);
        hit(tally);
        hit(tally);
        miss(tally);

        expect(tally.streak).toBe(0);
        expect(tally.bestStreak).toBe(3);
        expect(accuracyOf(tally)).toBe(75);
    });

    it('builds a payload the backend accepts', () => {
        const tally = createTally();

        for (let index = 0; index < 50; index += 1) hit(tally);

        miss(tally);

        const payload = buildPayload(tally, 30, 'KEY_MATCH', 'BEGINNER');

        // 50 characters / 5 = 10 words in half a minute = 20 WPM.
        expect(payload.wpm).toBe(20);
        expect(payload.accuracy).toBe(98);
        expect(payload.correctCharacters).toBe(50);
        expect(payload.incorrectCharacters).toBe(1);
        expect(payload.durationSeconds).toBe(30);
        expect(payload.gameType).toBe('KEY_MATCH');
    });

    it('never claims more speed than the characters allow', () => {
        const tally = createTally();

        hit(tally);

        const payload = buildPayload(tally, 1, 'KEY_MATCH', 'BEGINNER');
        const implied = (payload.correctCharacters / 5) / (payload.durationSeconds / 60);

        expect(payload.wpm).toBeLessThanOrEqual(implied * 1.05 + 2);
        expect(wpmOf(createTally(), 0)).toBe(0);
    });
});

describe('words', () => {
    it('scrambles a word into the same letters in a different order', () => {
        for (const [word] of BUILDER_WORDS) {
            const letters = scramble(word);

            expect([...letters].sort().join('')).toBe([...word].sort().join(''));
        }

        expect(scramble('code').join('')).not.toBe('code');
    });

    it('keeps the same items when shuffling', () => {
        expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
    });

    it('gets harder as the round goes on', () => {
        expect(quickRound(0).pool).toBe(QUICK_WORDS.short);
        expect(quickRound(6).pool).toBe(QUICK_WORDS.medium);
        expect(quickRound(20).pool).toBe(QUICK_WORDS.long);
        expect(quickRound(20).seconds).toBeGreaterThan(quickRound(0).seconds);
    });

    it('uses lowercase letters only', () => {
        const all = [...BUILDER_WORDS.map(([word]) => word), ...Object.values(QUICK_WORDS).flat()];

        expect(all.every((word) => /^[a-z]+$/.test(word))).toBe(true);
    });
});
