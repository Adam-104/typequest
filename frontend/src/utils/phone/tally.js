// Score keeping for the phone games, and the payload the backend expects.
// Every correct tap or letter counts as one character, so the speed shown is
// the same "characters / 5 per minute" measure as in the typing games.

export function createTally() {
    return {score: 0, correct: 0, wrong: 0, streak: 0, bestStreak: 0};
}

export const multiplierOf = (streak) => Math.min(5, 1 + Math.floor(streak / 5));

// One correct tap or letter.
export function hit(tally, base = 10) {
    tally.streak += 1;
    tally.bestStreak = Math.max(tally.bestStreak, tally.streak);
    tally.correct += 1;
    tally.score += base * multiplierOf(tally.streak - 1);
}

export function miss(tally) {
    tally.wrong += 1;
    tally.streak = 0;
}

export const accuracyOf = (tally) => {
    const total = tally.correct + tally.wrong;

    return total ? Math.round((tally.correct / total) * 100) : 0;
};

export const wpmOf = (tally, seconds) =>
    Math.min(300, Math.round(tally.correct / 5 / (Math.max(1, seconds) / 60)));

export function buildPayload(tally, seconds, gameType, difficulty) {
    const durationSeconds = Math.max(1, Math.round(seconds));

    return {
        wpm: wpmOf(tally, durationSeconds),
        accuracy: accuracyOf(tally),
        correctCharacters: tally.correct,
        incorrectCharacters: tally.wrong,
        durationSeconds,
        gameType,
        difficulty,
    };
}
