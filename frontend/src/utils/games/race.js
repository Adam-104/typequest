// Typing Racer: four cars on a track. Rivals have their own pace; you move
// as fast as you type. Twenty correct letters in a row fire the nitro, which
// slows the rivals for a few seconds.

export const RACE_RULES = {
    nitroStreak: 20,
    nitroMs: 3000,
    nitroSlow: 0.8,
    rivals: [
        {id: 'comet', name: 'Comet', pace: 1.0},
        {id: 'bolt', name: 'Bolt', pace: 1.3},
        {id: 'turbo', name: 'Turbo', pace: 1.65},
    ],
};

export const ordinal = (place) => ['', '1st', '2nd', '3rd', '4th'][place] ?? `${place}th`;

export function createRace(random = Math.random) {
    return {
        elapsed: 0,
        nitroUntil: 0,
        nitros: 0,
        // Each rival drifts between fast and slow on its own rhythm.
        cars: RACE_RULES.rivals.map((rival) => ({
            ...rival,
            position: 0,
            finishedAt: null,
            phase: random() * Math.PI * 2,
            rhythm: 0.7 + random() * 0.6,
        })),
    };
}

// Percent of the track a rival covers per second at this moment.
export function rivalSpeed(car, elapsedMs, basePerSecond, nitro) {
    const wobble = 1 + 0.22 * Math.sin(car.phase + (elapsedMs / 1000) * car.rhythm);

    return basePerSecond * car.pace * wobble * (nitro ? RACE_RULES.nitroSlow : 1);
}

export function tickRace(race, dt, basePerSecond) {
    race.elapsed += dt;

    const nitro = race.elapsed < race.nitroUntil;

    for (const car of race.cars) {
        if (car.finishedAt !== null) continue;

        car.position += rivalSpeed(car, race.elapsed, basePerSecond, nitro) * (dt / 1000);

        if (car.position >= 100) {
            car.position = 100;
            car.finishedAt = race.elapsed;
        }
    }
}

// Called for every correct letter in a row. Returns true when nitro fires.
export function noteStreak(race, streak) {
    if (streak > 0 && streak % RACE_RULES.nitroStreak === 0) {
        race.nitroUntil = race.elapsed + RACE_RULES.nitroMs;
        race.nitros += 1;

        return true;
    }

    return false;
}

// Place of the player: one more than the rivals that finished first.
export function placeOf(race, finishMs) {
    return 1 + race.cars.filter((car) => car.finishedAt !== null && car.finishedAt < finishMs).length;
}

// Where the lanes are ranked while the race runs.
export function standings(race, playerPosition) {
    return [
        {id: 'you', position: playerPosition},
        ...race.cars.map((car) => ({id: car.id, position: car.position})),
    ].sort((a, b) => b.position - a.position);
}
