import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {calculateStreak, lessonActivity, summarizeHistory, weekActivity} from './progression';

const day = (offset) => ({playedAt: new Date(2026, 11, 20 + offset, 12, 0).toISOString()});

describe('streaks and the weekly view', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 20, 18, 0)); // a Sunday
    });
    afterEach(() => vi.useRealTimers());

    it('counts consecutive days ending today', () => {
        expect(calculateStreak([day(0), day(-1), day(-2)])).toBe(3);
    });

    it('keeps the streak alive until the end of today', () => {
        expect(calculateStreak([day(-1), day(-2)])).toBe(2);
    });

    it('breaks the streak after a missed day', () => {
        expect(calculateStreak([day(-2), day(-3)])).toBe(0);
    });

    it('lets lesson days count too', () => {
        const lessons = lessonActivity({'1-1': {updatedAt: day(-1).playedAt}, '1-2': {completedAt: day(0).playedAt}});

        expect(calculateStreak([...lessons])).toBe(2);
        expect(summarizeHistory([], lessons).streak).toBe(2);
    });

    it('marks the days of this week that had activity', () => {
        const week = weekActivity([day(0), day(-2)]);

        expect(week.filter((entry) => entry.played)).toHaveLength(2);
        expect(week[6].today).toBe(true);
    });
});
