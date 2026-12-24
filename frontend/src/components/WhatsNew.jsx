import {useCallback, useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation} from 'react-router-dom';

import {useAuth} from '../context/AuthContext';
import {TAG_LABELS} from '../data/releases';
import {isSnowSeason} from '../utils/season';
import {hasSeenRelease, isCalmPage, latestRelease, markReleaseSeen} from '../utils/whatsNew';

import '../styles/dialog.css';
import '../styles/whats-new.css';

function NewsList({items}) {
    return (
        <ul className="wn-list">
            {items.map(({icon, title, text, tag}) => (
                <li key={title}>
                    <span className="wn-icon" aria-hidden="true">{icon}</span>
                    <span>
                        {tag && <span className={`wn-tag wn-tag--${tag}`}>{TAG_LABELS[tag]}</span>}
                        <strong>{title}</strong> {text}
                    </span>
                </li>
            ))}
        </ul>
    );
}

// Shown once per player for the newest entry in data/releases.js (major updates only).
export default function WhatsNew() {
    const {user, isAuthenticated} = useAuth();
    const {pathname} = useLocation();
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState(0);
    const titleId = useId();
    const closeRef = useRef(null);
    const userId = user?.userId;
    const release = latestRelease();

    useEffect(() => {
        if (!isAuthenticated || userId == null || !isCalmPage(pathname)) return;
        if (!hasSeenRelease(userId, release)) setOpen(true);
    }, [isAuthenticated, userId, pathname, release]);

    const close = useCallback(() => {
        if (userId != null) markReleaseSeen(userId, release);
        setOpen(false);
    }, [userId, release]);

    useEffect(() => {
        if (!open) return undefined;
        closeRef.current?.focus();

        const onKey = (event) => {
            if (event.key === 'Escape') close();
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, close]);

    if (!open || !release) return null;

    const section = release.sections[tab] ?? release.sections[0];

    return createPortal(
        <div
            className="dialog-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <section className="dialog-card wn-card" role="dialog" aria-modal="true" aria-labelledby={titleId}>
                {isSnowSeason() && <p className="wn-festive">🎄 Merry Christmas and a happy new year!</p>}
                <h2 id={titleId}>{release.title}</h2>
                {release.intro && <p className="wn-intro">{release.intro}</p>}

                {release.sections.length > 1 && (
                    <div className="wn-tabs" role="tablist" aria-label="Update topics">
                        {release.sections.map((s, i) => (
                            <button
                                key={s.label}
                                type="button"
                                role="tab"
                                aria-selected={tab === i}
                                className={tab === i ? 'is-on' : ''}
                                onClick={() => setTab(i)}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                )}

                <div role="tabpanel">
                    <NewsList items={section.items}/>
                    {section.note && <p className="wn-note">{section.note}</p>}
                </div>

                <div className="dialog-actions">
                    <button ref={closeRef} type="button" className="dialog-btn dialog-btn--primary" onClick={close}>
                        Got it, let’s play
                    </button>
                </div>
            </section>
        </div>,
        document.body,
    );
}
