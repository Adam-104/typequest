import {beforeEach, describe, expect, it} from 'vitest';

import {clearDraft, draftPercent, listDrafts, readDraft, saveDraft} from './lessonDraft';
import {getAllLessons, getExercise} from '../data/curriculum';

const lesson = getAllLessons()[1];
const source = getExercise(lesson.id).target ?? 'asdf jkl;';
const draft = (extra = {}) => ({
    source,
    difficulty: 'beginner',
    target: 'type this line please',
    typed: 'type th',
    keys: 7,
    wrong: 0,
    elapsedMs: 900,
    ...extra,
});

describe('lesson drafts', () => {
    beforeEach(() => localStorage.clear());

    it('saves and reads back a run in progress', () => {
        saveDraft(7, lesson.id, draft());

        expect(readDraft(7, lesson.id).typed).toBe('type th');
        expect(draftPercent(readDraft(7, lesson.id))).toBe(33);
    });

    it('keeps drafts separate for each player', () => {
        saveDraft(7, lesson.id, draft());

        expect(readDraft(8, lesson.id)).toBeNull();
        expect(readDraft('guest', lesson.id)).toBeNull();
    });

    it('forgets a draft once it is cleared', () => {
        saveDraft(7, lesson.id, draft());
        clearDraft(7, lesson.id);

        expect(readDraft(7, lesson.id)).toBeNull();
    });

    it('ignores a draft made from older lesson text and removes it', () => {
        saveDraft(7, lesson.id, draft({source: 'old text'}));

        expect(readDraft(7, lesson.id)).toBeNull();
        expect(localStorage.length).toBe(0);
    });

    it('ignores a finished or empty run, an expired draft and broken data', () => {
        saveDraft(7, lesson.id, draft({typed: ''}));
        expect(readDraft(7, lesson.id)).toBeNull();

        saveDraft(7, lesson.id, draft({typed: 'type this line please'}));
        expect(readDraft(7, lesson.id)).toBeNull();

        saveDraft(7, lesson.id, draft());
        const key = localStorage.key(0);
        const old = JSON.parse(localStorage.getItem(key));

        old.savedAt = Date.now() - 8 * 24 * 3600 * 1000;
        localStorage.setItem(key, JSON.stringify(old));
        expect(readDraft(7, lesson.id)).toBeNull();

        localStorage.setItem(key, '{not json');
        expect(readDraft(7, lesson.id)).toBeNull();
    });

    it('lists the newest draft first', () => {
        const [first, second] = getAllLessons();

        saveDraft(7, first.id, draft({source: getExercise(first.id).target ?? 'asdf jkl;'}));
        saveDraft(7, second.id, draft());

        const key = `typequest-lesson-draft:7:${first.id}`;
        const older = JSON.parse(localStorage.getItem(key));

        older.savedAt -= 60000;
        localStorage.setItem(key, JSON.stringify(older));

        expect(listDrafts(7).map((entry) => entry.lessonId)).toEqual([second.id, first.id]);
    });
});
