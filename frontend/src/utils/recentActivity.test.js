import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {formatWhen, timeAgo} from './recentActivity';

describe('recent activity times', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 11, 20, 18, 0, 0));
    });
    afterEach(() => vi.useRealTimers());

    it('says Today with the time for the same day', () => {
        expect(formatWhen(new Date(2026, 11, 20, 9, 5))).toMatch(/^Today, /);
    });

    it('says Yesterday for the day before', () => {
        expect(formatWhen(new Date(2026, 11, 19, 23, 0))).toBe('Yesterday');
    });

    it('uses a short date for older days and returns nothing for bad input', () => {
        expect(formatWhen(new Date(2026, 11, 17, 10, 0))).toMatch(/17/);
        expect(formatWhen('not a date')).toBe('');
    });

    it('describes how long ago something happened', () => {
        expect(timeAgo(new Date(2026, 11, 20, 17, 59, 40))).toBe('just now');
        expect(timeAgo(new Date(2026, 11, 20, 17, 30))).toBe('30 minutes ago');
        expect(timeAgo(new Date(2026, 11, 20, 15, 0))).toBe('3 hours ago');
        expect(timeAgo(new Date(2026, 11, 18, 18, 0))).toBe('2 days ago');
    });
});
