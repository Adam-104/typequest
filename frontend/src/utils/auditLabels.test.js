import {describe, expect, it} from 'vitest';

import {actionLabel} from './auditLabels';

describe('actionLabel', () => {
    it('names known actions', () => {
        expect(actionLabel('DELETE_GAME_RESULT')).toBe('Deleted a score');
    });

    it('falls back to readable text for new codes', () => {
        expect(actionLabel('SOME_NEW_THING')).toBe('some new thing');
    });

    it('survives a missing code', () => {
        expect(actionLabel(undefined)).toBe('');
    });
});
