import {useMemo, useState} from 'react';

import {isSnowSeason, makeFlakes} from '../utils/season';

import '../styles/snow.css';

const KEY = 'typequest.snow';

function readOn() {
    try {
        return localStorage.getItem(KEY) !== 'off';
    } catch {
        return true;
    }
}

// Gentle snow from 1 December to 1 January. Never catches clicks, and the
// stylesheet switches it off for people who asked for reduced motion.
export default function Snowfall() {
    const season = isSnowSeason();
    const [on, setOn] = useState(readOn);
    const flakes = useMemo(
        () => makeFlakes(window.matchMedia?.('(max-width: 700px)').matches ? 18 : 40),
        [],
    );

    if (!season) return null;

    function toggle() {
        const next = !on;
        setOn(next);
        try {
            localStorage.setItem(KEY, next ? 'on' : 'off');
        } catch {
            // ignore
        }
    }

    return (
        <>
            {on && (
                <div className="snow" aria-hidden="true">
                    {flakes.map((f) => (
                        <span
                            key={f.id}
                            className="snow-flake"
                            style={{
                                left: `${f.left}%`,
                                '--s': `${f.size}rem`,
                                '--fall': `${f.fall}s`,
                                '--sway': `${f.sway}px`,
                                animationDelay: `${f.delay}s`,
                            }}
                        >
                            ❄
                        </span>
                    ))}
                </div>
            )}
            <button
                type="button"
                className="snow-toggle"
                aria-pressed={on}
                aria-label={on ? 'Turn snow off' : 'Turn snow on'}
                title={on ? 'Turn snow off' : 'Turn snow on'}
                onClick={toggle}
            >
                ❄
            </button>
        </>
    );
}
