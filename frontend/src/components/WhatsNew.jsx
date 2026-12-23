import {useCallback, useEffect, useId, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation} from 'react-router-dom';

import {useAuth} from '../context/AuthContext';
import {isSnowSeason} from '../utils/season';
import {
    GAME_NEWS,
    PHONE_NEWS,
    hasSeenWhatsNew,
    isCalmPage,
    markWhatsNewSeen,
} from '../utils/whatsNew';

import '../styles/dialog.css';
import '../styles/whats-new.css';

function NewsList({items}) {
    return (
        <ul className="wn-list">
            {items.map(([icon, title, text]) => (
                <li key={title}>
                    <span className="wn-icon" aria-hidden="true">{icon}</span>
                    <span><strong>{title}</strong> {text}</span>
                </li>
            ))}
        </ul>
    );
}

export default function WhatsNew() {
    const {user, isAuthenticated} = useAuth();
    const {pathname} = useLocation();
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('games');
    const titleId = useId();
    const closeRef = useRef(null);
    const userId = user?.userId;

    useEffect(() => {
        if (isAuthenticated && userId != null && isCalmPage(pathname) && !hasSeenWhatsNew(userId)) {
            setOpen(true);
        }
    }, [isAuthenticated, userId, pathname]);

    const close = useCallback(() => {
        if (userId != null) markWhatsNewSeen(userId);
        setOpen(false);
    }, [userId]);

    useEffect(() => {
        if (!open) return undefined;
        closeRef.current?.focus();

        const onKey = (event) => {
            if (event.key === 'Escape') close();
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, close]);

    if (!open) return null;

    const festive = isSnowSeason();

    return createPortal(
        <div
            className="dialog-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <section className="dialog-card wn-card" role="dialog" aria-modal="true" aria-labelledby={titleId}>
                {festive && <p className="wn-festive">🎄 Merry Christmas and a happy new year!</p>}
                <h2 id={titleId}>What’s new in TypeQuest</h2>
                <p className="wn-intro">Every game now plays differently, and phones get games of their own.</p>

                <div className="wn-tabs" role="tablist" aria-label="Update topics">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'games'}
                        className={tab === 'games' ? 'is-on' : ''}
                        onClick={() => setTab('games')}
                    >
                        Games
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'phone'}
                        className={tab === 'phone' ? 'is-on' : ''}
                        onClick={() => setTab('phone')}
                    >
                        On your phone
                    </button>
                </div>

                <div role="tabpanel">
                    {tab === 'games' ? (
                        <NewsList items={GAME_NEWS}/>
                    ) : (
                        <>
                            <NewsList items={PHONE_NEWS}/>
                            <p className="wn-note">These four appear on the Games page when your screen is small.</p>
                        </>
                    )}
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
