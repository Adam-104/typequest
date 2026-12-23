// The keyboard layout, and which finger presses which key (touch typing).

export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

export const FINGERS = {
    'left-pinky': {label: 'Left pinky', keys: 'qaz'},
    'left-ring': {label: 'Left ring finger', keys: 'wsx'},
    'left-middle': {label: 'Left middle finger', keys: 'edc'},
    'left-index': {label: 'Left index finger', keys: 'rfvtgb'},
    'right-index': {label: 'Right index finger', keys: 'yhnujm'},
    'right-middle': {label: 'Right middle finger', keys: 'ik'},
    'right-ring': {label: 'Right ring finger', keys: 'ol'},
    'right-pinky': {label: 'Right pinky', keys: 'p'},
};

const BY_KEY = Object.fromEntries(
    Object.entries(FINGERS).flatMap(([id, finger]) => finger.keys.split('').map((key) => [key, id])),
);

export const fingerOf = (key) => BY_KEY[key] ?? null;
export const fingerLabel = (key) => FINGERS[fingerOf(key)]?.label ?? '';

// Letters to practise, from easy to hard.
export const LEVELS = {
    home: {label: 'Home row', keys: 'asdfghjkl', blurb: 'Where your fingers rest.'},
    top: {label: 'Top row', keys: 'qwertyuiop', blurb: 'Reach up from the home row.'},
    bottom: {label: 'Bottom row', keys: 'zxcvbnm', blurb: 'Reach down from the home row.'},
    all: {label: 'All letters', keys: 'abcdefghijklmnopqrstuvwxyz', blurb: 'The whole keyboard.'},
};

// Key Match starts on the home row and adds rows as the streak grows.
export function poolForStreak(streak) {
    if (streak >= 12) return LEVELS.all.keys;
    if (streak >= 6) return LEVELS.home.keys + LEVELS.top.keys;

    return LEVELS.home.keys;
}

export function nextKey(pool, previous, random = Math.random) {
    const choices = pool.split('').filter((key) => key !== previous);

    return choices[Math.floor(random() * choices.length)];
}
