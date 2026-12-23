import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';

import useCaretInView from '../../hooks/useCaretInView';
import useGameSubmission from '../../hooks/useGameSubmission';
import useSound from '../../hooks/useSound';
import {
    RACE_RULES, createRace, noteStreak, ordinal, placeOf, standings, tickRace,
} from '../../utils/games/race';
import RewardBanner from '../RewardBanner';
import RotateButton from '../RotateButton';
import SoundToggle from './SoundToggle';
import '../../styles/keycap.css';
import '../../styles/arcade.css';
import '../../styles/passage.css';
import '../../styles/paper-play.css';
import '../../styles/scenes.css';

const BASE_PER_SECOND = 1.05;
const COUNTDOWN_STEP_MS = 800;

const config = {
    id: 'typing-racer',
    theme: 'racer',
    title: 'Typing Racer',
    gameType: 'TYPING_RACE',
    difficulty: 'INTERMEDIATE',
};

const RULES = [
    'Type the passage exactly. Typos stay in the text until you fix them.',
    'Three rivals race you: Comet is steady, Bolt is quick, Turbo is fast.',
    'Type 20 letters in a row with no mistake to fire the nitro and slow the rivals for 3 seconds.',
];

function pick(list, previous = '') {
    const choices = list.filter((text) => text !== previous);

    return choices[Math.floor(Math.random() * choices.length)] ?? list[0];
}

function measure(typed, passage) {
    let correct = 0;

    for (let index = 0; index < typed.length; index += 1) {
        if (typed[index] === passage[index]) correct += 1;
    }

    return {
        correct,
        mistakes: typed.length - correct,
        accuracy: typed.length ? Math.round((correct / typed.length) * 100) : 100,
    };
}

function readBest() {
    try {
        return Number(localStorage.getItem(`typequest-best-wpm-${config.id}`)) || 0;
    } catch {
        return 0;
    }
}

function writeBest(wpm) {
    try {
        localStorage.setItem(`typequest-best-wpm-${config.id}`, String(wpm));
    } catch {
        // Private mode: the best score just is not kept.
    }
}

function Car({tone, nitro}) {
    return (
        <svg className={`rt-car is-${tone}${nitro ? ' has-nitro' : ''}`} viewBox="0 0 64 30" aria-hidden="true">
            {nitro && <path className="rt-flame" d="M0 15 L12 9 L12 21 Z"/>}
            <rect className="rt-body" x="10" y="6" width="46" height="18" rx="8"/>
            <path className="rt-glass" d="M32 9 L44 9 L48 15 L44 21 L32 21 Z"/>
            <rect className="rt-wheel" x="16" y="3" width="10" height="4" rx="2"/>
            <rect className="rt-wheel" x="16" y="23" width="10" height="4" rx="2"/>
            <rect className="rt-wheel" x="42" y="3" width="10" height="4" rx="2"/>
            <rect className="rt-wheel" x="42" y="23" width="10" height="4" rx="2"/>
        </svg>
    );
}

// Four cars on a track. You move as fast as you type.
export default function RaceTrack({passages}) {
    const navigate = useNavigate();

    const [phase, setPhase] = useState('ready'); // ready | countdown | playing | finished
    const [passage, setPassage] = useState(() => pick(passages));
    const [typed, setTyped] = useState('');
    const [countdown, setCountdown] = useState(null);
    const [result, setResult] = useState(null);
    const [best, setBest] = useState(readBest);
    const [race, setRace] = useState(() => createRace());
    const [nitroOn, setNitroOn] = useState(false);

    const inputRef = useRef(null);
    const raceRef = useRef(race);
    const typedRef = useRef('');
    const streakRef = useRef(0);
    const finishedRef = useRef(false);

    const {play, typeKey} = useSound();
    const {submission, submit, retry, reset: resetSubmission} = useGameSubmission();

    const finish = useCallback((value) => {
        if (finishedRef.current) return;

        finishedRef.current = true;

        const current = raceRef.current;
        const ms = current.elapsed;
        const seconds = Math.max(1, Math.round(ms / 1000));
        const {correct, mistakes, accuracy} = measure(value, passage);
        const wpm = Math.min(300, Math.round(correct / 5 / (seconds / 60)));
        const place = placeOf(current, ms);
        const previousBest = readBest();
        const isBest = wpm > previousBest;

        if (isBest) writeBest(wpm);

        setBest(Math.max(previousBest, wpm));
        setResult({wpm, accuracy, mistakes, seconds, place, nitros: current.nitros, isBest});
        setPhase('finished');
        play(isBest ? 'best' : place === 1 ? 'win' : 'lose');

        if (correct > 0) {
            submit({
                wpm,
                accuracy,
                correctCharacters: correct,
                incorrectCharacters: mistakes,
                durationSeconds: seconds,
                gameType: config.gameType,
                difficulty: config.difficulty,
            });
        }
    }, [passage, play, submit]);

    // The race clock: moves the rivals ten times a second.
    useEffect(() => {
        if (phase !== 'playing') return undefined;

        let last = performance.now();

        const timer = setInterval(() => {
            const now = performance.now();
            const current = raceRef.current;

            tickRace(current, now - last, BASE_PER_SECOND);
            last = now;
            setNitroOn(current.elapsed < current.nitroUntil);
            setRace({...current, cars: current.cars.map((car) => ({...car}))});
        }, 100);

        return () => clearInterval(timer);
    }, [phase]);

    // 3, 2, 1, GO.
    useEffect(() => {
        if (phase !== 'countdown') return undefined;

        if (countdown > 0) play('tick');

        const timer = setTimeout(() => {
            if (countdown <= 0) {
                setCountdown(null);
                setPhase('playing');
                play('go');
            } else {
                setCountdown(countdown - 1);
            }
        }, COUNTDOWN_STEP_MS);

        return () => clearTimeout(timer);
    }, [phase, countdown, play]);

    useEffect(() => {
        if (phase === 'playing') inputRef.current?.focus();
    }, [phase]);

    const restart = useCallback((newText) => {
        finishedRef.current = false;
        typedRef.current = '';
        streakRef.current = 0;
        raceRef.current = createRace();
        resetSubmission();
        setRace(raceRef.current);
        setNitroOn(false);
        setTyped('');
        setCountdown(null);
        setResult(null);
        setPhase('ready');

        if (newText) setPassage((current) => pick(passages, current));
    }, [passages, resetSubmission]);

    const startRace = useCallback(() => {
        if (phase !== 'ready') return;

        setCountdown(3);
        setPhase('countdown');
    }, [phase]);

    useEffect(() => {
        function handleKey(event) {
            if (event.key === 'Escape' && phase !== 'ready') {
                restart(false);
            } else if (event.key === 'Enter') {
                if (event.target.closest?.('button, a')) return;

                if (phase === 'ready') {
                    event.preventDefault();
                    startRace();
                } else if (phase === 'finished') {
                    event.preventDefault();
                    restart(true);
                }
            }
        }

        window.addEventListener('keydown', handleKey);

        return () => window.removeEventListener('keydown', handleKey);
    }, [phase, restart, startRace]);

    function handleChange(event) {
        if (phase !== 'playing') return;

        const value = event.target.value.replace(/\n/g, '').slice(0, passage.length);

        if (value.length > typedRef.current.length) {
            const latest = value.length - 1;
            const ok = value[latest] === passage[latest];

            typeKey(passage[latest], ok);

            // A mistake breaks the streak; twenty correct letters fire nitro.
            if (ok) {
                streakRef.current += 1;

                if (noteStreak(raceRef.current, streakRef.current)) play('best');
            } else {
                streakRef.current = 0;
            }
        }

        typedRef.current = value;
        setTyped(value);

        if (value === passage) finish(value);
    }

    const live = measure(typed, passage);
    const you = Math.min(100, (typed.length / passage.length) * 100);
    const elapsedSeconds = race.elapsed / 1000;
    const liveWpm = race.elapsed >= 1500
        ? Math.min(300, Math.round(live.correct / 5 / (elapsedSeconds / 60)))
        : 0;

    const order = useMemo(() => standings(race, you).map((entry) => entry.id), [race, you]);
    const rank = order.indexOf('you') + 1;

    const characters = useMemo(
        () => passage.split('').map((char, index) => {
            let state = 'kc-ch';

            if (index < typed.length) {
                state += typed[index] === char ? ' is-ok' : ' is-bad';
            } else if (index === typed.length && (phase === 'playing' || phase === 'ready')) {
                state += ' is-current';
            }

            return <span key={index} className={state}>{char}</span>;
        }),
        [passage, typed, phase],
    );

    useCaretInView(typed.length, phase === 'playing');

    const lanes = [
        {id: 'you', name: 'You', progress: you, tone: 'you', nitro: nitroOn},
        ...race.cars.map((car, index) => ({
            id: car.id, name: car.name, progress: car.position, tone: `rival-${index + 1}`, nitro: false,
        })),
    ];

    const alert = phase !== 'playing'
        ? {text: 'Type fast or the rivals win the race. Mistakes slow you down until you fix them.'}
        : rank === 4
            ? {danger: true, text: 'You are last! Type faster, the rivals are pulling away.'}
            : rank === 1
                ? {text: 'You are in the lead! Keep typing fast or they will catch you.'}
                : {danger: true, text: `You are ${ordinal(rank)}. Type faster to overtake the cars ahead.`};

    const mm = (value) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(Math.floor(value % 60)).padStart(2, '0')}`;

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
                    <span className="kc-best">Best <strong>{best}</strong> WPM</span>
                    <SoundToggle/>
                </div>
            </header>

            <p className="kc-alert" data-danger={Boolean(alert.danger)} role="note">
                <strong>{alert.danger ? 'Danger' : 'Remember'}</strong> {alert.text}
            </p>

            <section className="kc-console" aria-label="Game status">
                <div className="kc-stat">
                    <span className="kc-stat-label">Position</span>
                    <strong className="kc-stat-value">{phase === 'playing' ? ordinal(rank) : '—'}</strong>
                    <span className="kc-stat-note">of 4 cars</span>
                </div>
                <div className="kc-stat">
                    <span className="kc-stat-label">Speed</span>
                    <strong className="kc-stat-value">{liveWpm} <small>WPM</small></strong>
                </div>
                <div className="kc-stat">
                    <span className="kc-stat-label">Accuracy</span>
                    <strong className="kc-stat-value">{live.accuracy}%</strong>
                </div>
                <div className="kc-stat">
                    <span className="kc-stat-label">Nitro</span>
                    <strong className="kc-stat-value" data-chain={nitroOn}>
                        {nitroOn ? 'ON' : `${streakRef.current % RACE_RULES.nitroStreak} / ${RACE_RULES.nitroStreak}`}
                    </strong>
                    <span className="kc-stat-note">Race clock {mm(elapsedSeconds)}</span>
                </div>
            </section>

            <section className="kc-field kc-field--passage sc sc-race" aria-label="Race and typing area">
                <div className="rt-track" aria-label="Race progress">
                    {lanes.map((lane) => (
                        <div className={`rt-lane${lane.id === 'you' ? ' is-you' : ''}`} key={lane.id}>
                            <span className="rt-name">{lane.name}</span>
                            <div className="rt-road">
                                <div className="rt-run">
                                    <span className="rt-car-wrap" style={{left: `${lane.progress}%`}}>
                                        <Car tone={lane.tone} nitro={lane.nitro}/>
                                    </span>
                                </div>
                                <span className="rt-flag" aria-hidden="true"/>
                            </div>
                            <span className="rt-pct">{Math.round(lane.progress)}%</span>
                        </div>
                    ))}
                </div>

                <div className="kc-passage-wrap" onClick={() => inputRef.current?.focus()}>
                    <p className="kc-passage" aria-hidden="true">{characters}</p>

                    <textarea
                        ref={inputRef}
                        className="kc-capture"
                        value={typed}
                        onChange={handleChange}
                        onPaste={(event) => event.preventDefault()}
                        onContextMenu={(event) => event.preventDefault()}
                        disabled={phase !== 'playing'}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                        aria-label="Type the passage shown above"
                    />
                </div>

                <div className="kc-tools">
                    <div className="kc-tools-actions">
                        <button
                            type="button"
                            className="kc-btn kc-btn--ghost kc-btn--sm"
                            onClick={() => restart(true)}
                            disabled={phase === 'playing' && typed.length === 0}
                        >
                            New text
                        </button>
                        <button
                            type="button"
                            className="kc-btn kc-btn--sm"
                            onClick={() => restart(false)}
                            disabled={phase === 'ready'}
                        >
                            Restart <kbd>Esc</kbd>
                        </button>
                    </div>
                </div>

                {phase === 'ready' && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>{config.title}</h2>
                            <p className="kc-card-lead">
                                Four cars, one track. Your typing is your engine.
                            </p>

                            <ul className="kc-rules">
                                {RULES.map((rule) => <li key={rule}>{rule}</li>)}
                            </ul>

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={startRace}
                                    autoFocus
                                >
                                    Start race <kbd>Enter</kbd>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {phase === 'countdown' && (
                    <div className="kc-overlay kc-overlay--light" aria-live="assertive">
                        <span className="kc-key kc-countdown">{countdown === 0 ? 'Go' : countdown}</span>
                    </div>
                )}

                {phase === 'finished' && result && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>
                                {result.place === 1
                                    ? 'You won the race'
                                    : `You finished ${ordinal(result.place)}`}
                            </h2>

                            <p className="kc-card-score">
                                <strong>{result.wpm}</strong> WPM
                                {result.isBest && <span className="kc-badge">New best</span>}
                            </p>

                            <dl className="kc-results">
                                <div><dt>Place</dt><dd>{ordinal(result.place)} of 4</dd></div>
                                <div><dt>Accuracy</dt><dd>{result.accuracy}%</dd></div>
                                <div><dt>Mistakes</dt><dd>{result.mistakes}</dd></div>
                                <div><dt>Nitro bursts</dt><dd>{result.nitros}</dd></div>
                                <div><dt>Time</dt><dd>{result.seconds}s</dd></div>
                            </dl>

                            <RewardBanner submission={submission} onRetry={retry}/>

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={() => restart(true)}
                                    autoFocus
                                >
                                    Race again <kbd>Enter</kbd>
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

            <p className="kc-hint kc-hint--page">
                Esc restarts the race. Enter starts a new one when you finish.
            </p>

            <div className="kc-sr" role="status" aria-live="polite">
                {phase === 'finished' && result
                    ? `Finished ${ordinal(result.place)}. ${result.wpm} words per minute.`
                    : ''}
            </div>
        </main>
    );
}
