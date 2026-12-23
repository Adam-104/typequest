// Where each game lives, so a row in Recent activity can open it.
export const GAME_ROUTES = {
    TYPING_SPEED_CHALLENGE: '/games/typing-speed',
    TYPING_RACE: '/games/typing-racer',
    WORD_SURVIVAL: '/games/word-survival',
    SPACE_MISSION: '/games/space-mission',
    NINJA_WORD_STRIKE: '/games/ninja-word-strike',
    KEY_MATCH: '/games/key-match',
    WORD_BUILDER: '/games/word-builder',
    FINGER_TRAINER: '/games/finger-trainer',
    QUICK_FIRE: '/games/quick-fire',
};

const time = (date) => date.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});

const sameDay = (a, b) => a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();

// "Today, 6:10 PM", "Yesterday", "Dec 17".
export function formatWhen(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    const now = new Date();
    const yesterday = new Date(now);

    yesterday.setDate(now.getDate() - 1);

    if (sameDay(date, now)) return `Today, ${time(date)}`;
    if (sameDay(date, yesterday)) return 'Yesterday';

    return date.toLocaleDateString([], date.getFullYear() === now.getFullYear()
        ? {month: 'short', day: 'numeric'}
        : {month: 'short', day: 'numeric', year: 'numeric'});
}

// "5 minutes ago", "3 hours ago", "2 days ago".
export function timeAgo(value) {
    const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);

    if (!Number.isFinite(minutes)) return '';
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;

    const hours = Math.round(minutes / 60);

    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

    const days = Math.round(hours / 24);

    return `${days} day${days === 1 ? '' : 's'} ago`;
}
