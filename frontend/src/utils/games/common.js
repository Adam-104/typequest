// Helpers shared by the arcade game rules. Every game keeps its state in one
// plain object that the rules mutate; the React hook copies it for drawing.

export const randomBetween = (min, max) => min + Math.random() * (max - min);
export const lerp = (from, to, t) => from + (to - from) * t;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Pick a word whose first letter is not already on screen, so the letters
// typed so far always point at exactly one target. Falls back to any word
// that is not on screen, then to any word at all.
export function pickWord(pool, onScreen, random = Math.random) {
    const letters = new Set(onScreen.map((text) => text[0]));
    const texts = new Set(onScreen);

    let choices = pool.filter((text) => !letters.has(text[0]));

    if (choices.length === 0) choices = pool.filter((text) => !texts.has(text));
    if (choices.length === 0) choices = pool;

    return choices[Math.floor(random() * choices.length)];
}

// The word the typed letters point at, if any.
export const targetOf = (words, input) =>
    input ? words.find((word) => word.text.startsWith(input)) ?? null : null;

// Score pop-ups live for a short time; this drops the old ones.
export function expire(list, now, lifetime) {
    return list.filter((item) => now - item.at < lifetime);
}
