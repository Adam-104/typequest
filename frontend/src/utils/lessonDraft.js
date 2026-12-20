import {getAllLessons, getExercise} from '../data/curriculum';

// A lesson you stopped halfway is saved in this browser so you can carry on.
// One draft per player per lesson. It is dropped when the lesson is finished,
// when you start fresh, or after a week.
const PREFIX = 'typequest-lesson-draft:';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const keyFor = (userId, lessonId) => `${PREFIX}${userId}:${lessonId}`;

export const draftOwner = (user) => user?.userId ?? 'guest';

// The text a lesson is built from. A draft made from older lesson text is ignored.
export const lessonSource = (lessonId) => getExercise(lessonId).target ?? 'asdf jkl;';

function valid(draft, source) {
    return Boolean(
        draft
        && typeof draft.target === 'string'
        && typeof draft.typed === 'string'
        && draft.typed.length > 0
        && draft.typed.length < draft.target.length
        && Date.now() - Number(draft.savedAt) < MAX_AGE_MS
        && (source === undefined || draft.source === source),
    );
}

export function saveDraft(userId, lessonId, draft) {
    try {
        localStorage.setItem(keyFor(userId, lessonId), JSON.stringify({...draft, lessonId, savedAt: Date.now()}));
    } catch {
        // Storage can be full or blocked. Losing a draft is fine.
    }
}

export function clearDraft(userId, lessonId) {
    try {
        localStorage.removeItem(keyFor(userId, lessonId));
    } catch {
        // Nothing to clear.
    }
}

export function readDraft(userId, lessonId) {
    try {
        const draft = JSON.parse(localStorage.getItem(keyFor(userId, lessonId)));

        if (valid(draft, lessonSource(lessonId))) return draft;

        if (draft) clearDraft(userId, lessonId);
    } catch {
        // A broken value is the same as no draft.
    }

    return null;
}

// Every usable draft of this player, newest first.
export function listDrafts(userId) {
    return getAllLessons()
        .map((lesson) => readDraft(userId, lesson.id))
        .filter(Boolean)
        .sort((a, b) => b.savedAt - a.savedAt);
}

export const draftPercent = (draft) => Math.round((draft.typed.length / draft.target.length) * 100);
