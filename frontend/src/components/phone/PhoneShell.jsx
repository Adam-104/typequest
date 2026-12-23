import {useEffect} from 'react';
import {useNavigate} from 'react-router-dom';

import RewardBanner from '../RewardBanner';
import RotateButton from '../RotateButton';
import SoundToggle from '../arcade/SoundToggle';
import '../../styles/keycap.css';
import '../../styles/arcade.css';
import '../../styles/paper-play.css';
import '../../styles/scenes.css';
import '../../styles/phone-games.css';

// The frame for the phone games: top bar, rule banner, status row, the game
// itself, and the start / pause / result cards.
//
//   stats       [{label, value, urgent?}]
//   alert       {text, danger?}
//   startExtra  extra controls on the start card (for example a level picker)
//   resultRows  (result) => [[label, value], ...]
export default function PhoneShell({
    config, session, stats, alert, children, startExtra, onStart, resultRows,
}) {
    const navigate = useNavigate();
    const {status, result, best, submission, retry, pause, resume} = session;
    const start = onStart ?? session.start;

    const playing = status === 'playing';
    const paused = status === 'paused';

    useEffect(() => {
        function handleKey(event) {
            if (event.key === 'Escape') {
                if (playing) pause();
                else if (paused) resume();
            }
        }

        window.addEventListener('keydown', handleKey);

        return () => window.removeEventListener('keydown', handleKey);
    }, [playing, paused, pause, resume]);

    return (
        <main className={`kc kc--paper kc-page kc-page--alert kc--${config.theme} ph-page`}>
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
                            {paused ? 'Resume' : 'Pause'}
                        </button>
                    )}
                </div>
            </header>

            {alert && (
                <p className="kc-alert" data-danger={Boolean(alert.danger)} role="note">
                    <strong>{alert.danger ? 'Danger' : 'Remember'}</strong> {alert.text}
                </p>
            )}

            <section className="kc-console ph-console" aria-label="Game status">
                {stats.map((stat) => (
                    <div className="kc-stat" key={stat.label}>
                        <span className="kc-stat-label">{stat.label}</span>
                        <strong className="kc-stat-value" data-urgent={Boolean(stat.urgent)}>{stat.value}</strong>
                    </div>
                ))}
            </section>

            <section className="kc-field ph-field" aria-label="Play area">
                {children}

                {status === 'ready' && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>{config.title}</h2>
                            <p className="kc-card-lead">{config.pitch}</p>

                            <ul className="kc-rules">
                                {config.rules.map((rule) => <li key={rule}>{rule}</li>)}
                            </ul>

                            {startExtra}

                            <div className="kc-card-actions">
                                <button
                                    type="button"
                                    className="kc-btn kc-btn--primary"
                                    onClick={() => start()}
                                    autoFocus
                                >
                                    Start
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
                                <button type="button" className="kc-btn kc-btn--primary" onClick={resume} autoFocus>
                                    Resume
                                </button>
                                <button type="button" className="kc-btn kc-btn--ghost" onClick={() => navigate('/games')}>
                                    Quit
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {status === 'finished' && result && (
                    <div className="kc-overlay">
                        <div className="kc-card">
                            <h2>{config.endings[result.reason] ?? 'Round over'}</h2>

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
                                <button type="button" className="kc-btn kc-btn--primary" onClick={() => start()} autoFocus>
                                    Play again
                                </button>
                                <button type="button" className="kc-btn kc-btn--ghost" onClick={() => navigate('/games')}>
                                    All games
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        </main>
    );
}

export const formatTime = (seconds) => `${Math.ceil(seconds)}s`;
