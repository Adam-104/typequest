// "What's new" card: shown once per player per release, after sign-in.
export const RELEASE_ID = '2026-12-games-phone';

const key = (userId) => `typequest.whatsNew.${RELEASE_ID}.${userId}`;

export function hasSeenWhatsNew(userId) {
    try {
        return localStorage.getItem(key(userId)) === '1';
    } catch {
        return false;
    }
}

export function markWhatsNewSeen(userId) {
    try {
        localStorage.setItem(key(userId), '1');
    } catch {
        // Private mode: the card may show again next time, which is harmless.
    }
}

// Only on calm pages; never on top of a lesson, a game or the admin area.
export function isCalmPage(pathname) {
    return !/^\/(games\/|learn\/lesson|practice|admin)/.test(pathname);
}

export const GAME_NEWS = [
    ['🏎️', 'Typing Racer', 'A real 4-lane track with 3 rivals. 20 clean letters in a row fire nitro.'],
    ['🧱', 'Word Survival', 'Words land as blocks in a tower. Clear them before it falls.'],
    ['🚀', 'Space Mission', 'Type to fire your laser at enemies and beat the bosses.'],
    ['🥷', 'Ninja Word Strike', 'Slice flying words, build a chain, never type a bomb.'],
    ['✨', 'Previews and tips', 'Every game card shows a live preview and a one-line warning.'],
];

export const PHONE_NEWS = [
    ['🎯', 'Key Match', 'Tap the key that matches the big letter.'],
    ['🔤', 'Word Builder', 'Tap jumbled letters to spell the word.'],
    ['🖐️', 'Finger Trainer', 'Learn which finger presses which key.'],
    ['⚡', 'Quick Fire', 'Type short words before the bar runs out.'],
];
