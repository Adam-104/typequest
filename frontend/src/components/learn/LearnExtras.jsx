import {useMemo} from 'react';
import {Link, useNavigate} from 'react-router-dom';

import {useAuth} from '../../context/AuthContext';
import {getLesson} from '../../data/curriculum';
import {useLessonProgress} from '../../context/LessonProgressContext';
import {usePlayer} from '../../context/PlayerContext';
import useRecentActivity from '../../hooks/useRecentActivity';
import {draftOwner, draftPercent, listDrafts} from '../../utils/lessonDraft';
import {totalKeystrokes, weakestKeys} from '../../utils/keyStats';
import {
    WEEKLY_GOAL_DAYS,
    calculateStreak,
    lessonActivity,
    weekActivity,
} from '../../utils/progression';
import {formatWhen, timeAgo} from '../../utils/recentActivity';

const ICONS = {lesson: '✎', game: '◎'};

// "Pick up where you left off": an unfinished lesson if there is one,
// otherwise the lesson you played last.
export function ResumeCard() {
    const navigate = useNavigate();
    const {user} = useAuth();
    const recent = useRecentActivity(5);

    const draft = useMemo(() => listDrafts(draftOwner(user))[0] ?? null, [user]);
    const last = recent.find((row) => row.kind === 'lesson') ?? null;

    if (draft) {
        const lesson = getLesson(draft.lessonId);

        if (lesson) {
            const go = (resume) => navigate(`/learn/lesson/${lesson.id}`, {state: {resume}});

            return (
                <section className="lp-resume" aria-label="Unfinished lesson">
                    <div className="lp-resume-main">
                        <span className="eyebrow">Unfinished lesson · saved {timeAgo(draft.savedAt)}</span>
                        <h2>{lesson.id} · {lesson.title}</h2>
                        <p>You were {draftPercent(draft)}% through this exercise.</p>
                    </div>
                    <div className="lp-resume-actions">
                        <button type="button" className="primary-button" onClick={() => go('continue')}>
                            Continue <span>→</span>
                        </button>
                        <button type="button" className="lp-ghost" onClick={() => go('fresh')}>Start fresh</button>
                    </div>
                </section>
            );
        }
    }

    if (!last) return null;

    return (
        <section className="lp-resume" aria-label="Last lesson">
            <div className="lp-resume-main">
                <span className="eyebrow">Last lesson · {timeAgo(last.at)}</span>
                <h2>{last.title.replace('Lesson ', '')}</h2>
                <p>{last.sub}{last.score ? ` · best ${last.score}` : ''}</p>
            </div>
            <div className="lp-resume-actions">
                <Link className="primary-button" to={last.to}>
                    {last.score ? `Retry to beat ${last.score}` : 'Open lesson'} <span>→</span>
                </Link>
            </div>
        </section>
    );
}

// The latest few lessons and games. Each row opens that lesson or game.
export function RecentActivity() {
    const {user} = useAuth();
    const rows = useRecentActivity(5);
    const drafts = useMemo(
        () => new Map(listDrafts(draftOwner(user)).map((draft) => [draft.lessonId, draft])),
        [user],
    );

    if (!rows.length) return null;

    return (
        <section className="lp-recent" aria-labelledby="lp-recent-title">
            <h3 id="lp-recent-title">Recent activity</h3>
            <ul>
                {rows.map((row) => {
                    const draft = row.lessonId ? drafts.get(row.lessonId) : null;

                    return (
                        <li key={row.key}>
                            <Link className="lp-recent-row" to={row.to}>
                                <span className="lp-recent-icon" aria-hidden="true">{ICONS[row.kind]}</span>
                                <span className="lp-recent-text">
                                    <strong>{row.title}</strong>
                                    <small>{draft ? `In progress · ${draftPercent(draft)}% typed` : row.sub}</small>
                                </span>
                                {row.score && <span className="lp-recent-score">{row.score}</span>}
                                <span className="lp-recent-when">{formatWhen(row.at)}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

// Streak and this week's goal. A day counts if you played a game or did a lesson.
export function WeekGoal() {
    const {history} = usePlayer();
    const {progress} = useLessonProgress();

    const all = useMemo(() => [...history, ...lessonActivity(progress)], [history, progress]);
    const streak = calculateStreak(all);
    const week = weekActivity(all);
    const days = week.filter((day) => day.played).length;
    const reached = days >= WEEKLY_GOAL_DAYS;

    return (
        <section className="lp-glance-card" aria-labelledby="lp-week-title">
            <h3 id="lp-week-title">Your week</h3>
            <p className="lp-glance-big">
                {streak > 0 ? `${streak}-day streak` : 'No streak yet'}
            </p>
            <div className="lp-week" role="img" aria-label={`${days} of ${WEEKLY_GOAL_DAYS} active days this week`}>
                {week.map((day, index) => (
                    <span key={index} className={`${day.played ? 'is-done' : ''}${day.today ? ' is-today' : ''}`}>
                        {day.letter}
                    </span>
                ))}
            </div>
            <p className="lp-glance-note">
                {reached
                    ? `Goal reached: ${days} active days this week.`
                    : `${days} of ${WEEKLY_GOAL_DAYS} active days this week. A game or a lesson counts.`}
            </p>
        </section>
    );
}

// The keys you miss or hit slowly, from the stats this browser keeps.
export function WeakKeys() {
    // Only keys with real misses: a slow key that is always right is not "missed".
    const {keys, tracked} = useMemo(() => ({
        keys: weakestKeys(5, 8).filter((key) => key.accuracy < 100),
        tracked: totalKeystrokes() > 0,
    }), []);

    return (
        <section className="lp-glance-card" aria-labelledby="lp-weak-title">
            <h3 id="lp-weak-title">Keys to work on</h3>
            {keys.length ? (
                <>
                    <ul className="lp-weak">
                        {keys.map((key) => (
                            <li key={key.char}>
                                <kbd>{key.char}</kbd>
                                <small>{key.accuracy}%</small>
                            </li>
                        ))}
                    </ul>
                    <p className="lp-glance-note">
                        These are the keys you miss most. <Link to="/practice">Practice these keys →</Link>
                    </p>
                </>
            ) : (
                <p className="lp-glance-note">
                    {tracked
                        ? 'No keys stand out right now. Keep typing and this will update.'
                        : 'Type a few lessons and games and TypeQuest will show which keys need the most work.'}
                </p>
            )}
        </section>
    );
}
