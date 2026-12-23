// Festive season: 1 December through 1 January (local time). Pure so it can be tested.
export function isSnowSeason(date = new Date()) {
    const month = date.getMonth();
    return month === 11 || (month === 0 && date.getDate() <= 1);
}

// Deterministic flake layout (no Math.random, so renders are stable and testable).
export function makeFlakes(count) {
    const flakes = [];
    let seed = 7;
    const next = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };

    for (let i = 0; i < count; i += 1) {
        flakes.push({
            id: i,
            left: Math.round(next() * 1000) / 10,
            size: Math.round((0.5 + next() * 0.9) * 100) / 100,
            fall: Math.round((9 + next() * 11) * 10) / 10,
            delay: Math.round(-next() * 20 * 10) / 10,
            sway: Math.round((10 + next() * 30) * 10) / 10,
        });
    }

    return flakes;
}
