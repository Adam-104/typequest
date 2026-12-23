import {useEffect, useRef} from 'react';
import {useNavigate} from 'react-router-dom';

import useSound from '../../hooks/useSound';
import RewardBanner from '../RewardBanner';
import RotateButton from '../RotateButton';
import SoundToggle from './SoundToggle';
import '../../styles/keycap.css';
import '../../styles/arcade.css';
import '../../styles/paper-play.css';
import '../../styles/scenes.css';

// One row of keycaps. `typed` letters are shown as already pressed.
export function Keys({text, typed = 0}) {
    return text.split('').map((letter, index) => (
        <span key={index} className={index < typed ? 'kc-key is-typed' : 'kc-key'}>
            {letter}
        </span>
    ));
}

// The frame around the three word games: top bar, status row, start / pause /
// result cards and the typing box. Each game supplies its own play area
// (children), status cells (stats) and sounds (sfx).
//
//   stats  [{label, value, meter?: {percent, level}, note?, urgent?}]
//   sfx    {clear(play, view, step), miss(play, view), score(view)}
//   scene  class for the play area, e.g. "sc-space"
export default function ArcadeShell({
    config, session, stats, sfx, scene, targets, children, resultRows, hint, alert,
}) {
    const navigate = useNavigate();
    const inputRef = useRef(null);

    const {status, input, view, result, best, submission} = session;
    const {start, pause, resume, changeInput, clearInput, retry} = session;

    const playing = status === 'playing';
    const paused = status === 'paused';

    useEffect(() => {
        if (playing) inputRef.current?.focus();
    }, [playing]);

    useEffect(() => {
        function handleKey(event) {
            if (event.key === 'Escape') {
                if (playing) pause();
                else if (paused) resume();
            } else if (event.key === 'Enter' && !playing && !paused) {
                if (event.target.closest?.('button, a')) return;

                event.preventDefault();
                start();
            }
        }

        window.addEventListener('keydown', handleKey);

        return () => window.removeEventListener('keydown', handleKey);
    }, [playing, paused, pause, resume, start]);

    // Sounds: each game decides what a clear and a miss sound like.
    const {play, typeKey} = useSound();
    const previous = useRef({status: 'ready', score: 0, missTick: 0, input: ''});

    useEffect(() => {
        const before = previous.current;

        if (status === 'playing' && (before.status === 'ready' || before.status === 'finished')) play('go');
        else if (status === 'paused' && before.status === 'playing') play('pause');
        else if (status === 'playing' && before.status === 'paused') play('resume');

        if (status === 'playing' && view.score > before.score) {
            sfx.clear(play, view, Math.max(0, view.combo - 1));
        }

        if (status === 'playing' && view.missTick > before.missTick) {
            sfx.miss(play, view);
        }

        if (status === 'finished' && before.status !== 'finished' && result) {
            if (result.isBest) play('best');
            else if (result.reason === 'resource') play('lose');
            else play('win');
        }

        previous.current = {...before, status, score: view.score, missTick: view.missTick};
    }, [status, view, result, sfx, play]);

    useEffect(() => {
        if (status === 'ready') previous.current = {...previous.current, score: 0, missTick: 0};
    }, [status]);

    function typeInto(value) {
        const before = previous.current.input;

        if (value.length > before.length) {
            const matches = targets(view).some((text) => text.startsWith(value));

            typeKey(value[value.length - 1], matches);
        }

        previous.current.input = value;
        changeInput(value);
    }

    const mistyped = Boolean(input) && !targets(view).some((text) => text.startsWith(input));

    const announcement = status === 'finished' && result
        ? `${config.endings[result.reason]}. Score ${result.score}.`
        : paused ? 'Paused.' : '';

    return (
        <main className={`kc kc--paper kc-page kc-page--alert kc--${config.theme}`}>
            <header className="kc-topbar">
                <button
                    type="button"
                    className="kc-btn kc-btn--ghost kc-btn--sm"
                    onClick={() => navigate('/games')}
                >
                    ← Games
                </button>

                <h1 className="kc-title">{config.title}</h1>

                <div className="kc-topbar-right">
                    <RotateButton/>
                    <span className="kc-best">Best <strong>{best}</strong></span>

                    <SoundToggle/>

                    {(playing || paused) && (
                        <button
                            type="button"
                            className="kc-btn kc-btn--ghost kc-btn--sm"
                            onClick={playing ? pause : resume}
                        >
                            {paused ? 'Resume' : 'Pause'} <kbd>Esc</kbd>
                        </button>
                    )}
                </div>
            </header>

            {alert && (
                <p className="kc-alert" data-danger={Boolean(alert.danger)} role="note">
                    <strong>{alert.danger ? 'Danger' : 'Remember'}</strong> {alert.text}
                </p>
            )}

            <section className="kc-console" aria-label="Game status">
                {stats.map((stat) => (
                    <div className="kc-stat" key={stat.label}>
                        <span className="kc-stat-label">{stat.label}</span>
                        <strong className="kc-stat-value" data-urgent={Boolean(stat.urgent)}>
                            {stat.value}
                        </strong>
                        {stat.meter && (
                            <div className="kc-meter" data-level={stat.meter.level} aria-hidden="true">
                                <div
                                    className="kc-meter-fill"
                                    style={{width: `${Math.max(0, Math.min(100, stat.meter.percent))}%`}}
                                />
                            </div>
                        )}
                        {stat.note && <span className="kc-stat-note">{stat.note}</span>}
                    </div>
                ))}
            </section>

            <section className={`kc-field sc ${scene}`} aria-label="Play area">
                {children}

                {status === 'ready' && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>{config.title}</h2>
                            <p className="kc-card-lead">{config.pitch}</p>

                            <ul className="kc-rules">
                                {config.rules.map((rule) => <li key={rule}>{rule}</li>)}
                            </ul>

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={start}
                                    autoFocus
                                >
                                    Start <kbd>Enter</kbd>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {paused && (
                    <div className="kc-overlay">
                        <div className="kc-card kc-card--small">
                            <h2>Paused</h2>
                            <p className="kc-card-lead">The game is frozen. Take a breath.</p>

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={resume}
                                    autoFocus
                                >
                                    Resume <kbd>Esc</kbd>
                                </button>
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--ghost"
                                    onClick={() => navigate('/games')}
                                >
                                    Quit
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {status === 'finished' && result && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>{config.endings[result.reason]}</h2>

                            <p className="kc-card-score">
                                <strong>{result.score}</strong> points
                                {result.isBest && <span className="kc-badge">New best</span>}
                            </p>

                            <dl className="kc-results">
                                {resultRows(result).map(([label, value]) => (
                                    <div key={label}>
                                        <dt>{label}</dt>
                                        <dd>{value}</dd>
                                    </div>
                                ))}
                            </dl>

                            <RewardBanner submission={submission} onRetry={retry}/>

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={start}
                                    autoFocus
                                >
                                    Play again <kbd>Enter</kbd>
                                </button>
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--ghost"
                                    onClick={() => navigate('/games')}
                                >
                                    All games
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            <form
                className="kc-inputbar"
                onSubmit={(event) => {
                    event.preventDefault();
                    clearInput();
                }}
            >
                <label className="kc-sr" htmlFor={`${config.id}-input`}>
                    Type the word you want to clear
                </label>

                <input
                    id={`${config.id}-input`}
                    ref={inputRef}
                    className="kc-input"
                    data-invalid={mistyped}
                    type="text"
                    value={input}
                    onChange={(event) => typeInto(event.target.value)}
                    placeholder={playing ? 'Type a word…' : 'Start a game to type'}
                    disabled={!playing}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                />

                <p className="kc-hint">
                    {mistyped ? 'No word starts with that. Backspace to fix it.' : hint}
                </p>
            </form>

            <div className="kc-sr" role="status" aria-live="polite">{announcement}</div>
        </main>
    );
}
