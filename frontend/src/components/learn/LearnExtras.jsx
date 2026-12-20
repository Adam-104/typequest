import {useMemo} from 'react';
import {Link, useNavigate} from 'react-router-dom';

import {useAuth} from '../../context/AuthContext';
import {getLesson} from '../../data/curriculum';
import useRecentActivity from '../../hooks/useRecentActivity';
import {draftOwner, draftPercent, listDrafts} from '../../utils/lessonDraft';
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
