import {RELEASES} from '../data/releases';

// The card shows only the newest release, and only to a player who has not seen it.
export const latestRelease = (releases = RELEASES) => releases[0] ?? null;

const key = (userId) => `typequest.whatsNew.seen.${userId}`;
const LEGACY_ID = '2026-12-games-phone'; // first version stored a per-release flag

export function hasSeenRelease(userId, release) {
    if (!release) return true;

    try {
        if (localStorage.getItem(key(userId)) === release.id) return true;
        return release.id === LEGACY_ID && localStorage.getItem(`typequest.whatsNew.${LEGACY_ID}.${userId}`) === '1';
    } catch {
        return false;
    }
}

export function markReleaseSeen(userId, release) {
    if (!release) return;

    try {
        localStorage.setItem(key(userId), release.id);
    } catch {
        // Private mode: the card may show again next time, which is harmless.
    }
}

// Only on calm pages; never on top of a lesson, a game or the admin area.
export function isCalmPage(pathname) {
    return !/^\/(games\/|learn\/lesson|practice|admin)/.test(pathname);
}
