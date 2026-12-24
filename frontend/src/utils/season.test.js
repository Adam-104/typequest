import {describe, expect, it} from 'vitest';

import {isSnowSeason, makeFlakes} from './season';
import {hasSeenRelease, isCalmPage, latestRelease, markReleaseSeen} from './whatsNew';

describe('season', () => {
    it('snows from 1 December to 1 January only', () => {
        expect(isSnowSeason(new Date(2026, 11, 1))).toBe(true);
        expect(isSnowSeason(new Date(2026, 11, 25))).toBe(true);
        expect(isSnowSeason(new Date(2027, 0, 1))).toBe(true);
        expect(isSnowSeason(new Date(2027, 0, 2))).toBe(false);
        expect(isSnowSeason(new Date(2026, 10, 30))).toBe(false);
    });

    it('makes the same flakes every time', () => {
        expect(makeFlakes(5)).toEqual(makeFlakes(5));
        expect(makeFlakes(5)).toHaveLength(5);
    });

    it('keeps the update card off play pages', () => {
        expect(isCalmPage('/')).toBe(true);
        expect(isCalmPage('/games')).toBe(true);
        expect(isCalmPage('/games/space-mission')).toBe(false);
        expect(isCalmPage('/learn/lesson/1-1')).toBe(false);
        expect(isCalmPage('/admin/users')).toBe(false);
    });
});

describe('what\'s new releases', () => {
    const a = {id: 'a'};
    const b = {id: 'b'};

    it('shows the newest release once per player', () => {
        expect(latestRelease([b, a])).toBe(b);
        expect(hasSeenRelease(1, b)).toBe(false);
        markReleaseSeen(1, b);
        expect(hasSeenRelease(1, b)).toBe(true);
        expect(hasSeenRelease(2, b)).toBe(false);
    });

    it('shows again only when a newer release is added', () => {
        markReleaseSeen(3, a);
        expect(hasSeenRelease(3, a)).toBe(true);
        expect(hasSeenRelease(3, b)).toBe(false);
    });
});
