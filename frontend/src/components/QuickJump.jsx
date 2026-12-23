import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation, useNavigate} from 'react-router-dom';

import {useAuth} from '../context/AuthContext';
import {useCurriculum} from '../context/CurriculumContext';
import {getAllLessons} from '../data/curriculum';
import '../styles/quickjump.css';

const PAGES = [
    {label: 'Learn', to: '/learn'},
    {label: 'Practice', to: '/practice'},
    {label: 'Games', to: '/games'},
    {label: 'History', to: '/history'},
    {label: 'Leaderboard', to: '/leaderboard'},
    {label: 'Achievements', to: '/achievements'},
    {label: 'Settings', to: '/settings'},
];

const GAMES = [
    {label: 'Typing Speed', to: '/games/typing-speed'},
    {label: 'Typing Racer', to: '/games/typing-racer'},
    {label: 'Word Survival', to: '/games/word-survival'},
    {label: 'Space Mission', to: '/games/space-mission'},
    {label: 'Ninja Word Strike', to: '/games/ninja-word-strike'},
    {label: 'Key Match', to: '/games/key-match'},
    {label: 'Word Builder', to: '/games/word-builder'},
    {label: 'Finger Trainer', to: '/games/finger-trainer'},
    {label: 'Quick Fire', to: '/games/quick-fire'},
];

// Places where keys are for typing or playing: the shortcut stays out of the way.
const QUIET = ['/games/', '/learn/lesson/', '/practice'];

const typingIn = (target) => target instanceof HTMLElement
    && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

// Press / or Ctrl+K anywhere to jump to a lesson, game or page.
export default function QuickJump() {
    const {isAuthenticated} = useAuth();
    const {pathname} = useLocation();
    const [open, setOpen] = useState(false);

    const quiet = QUIET.some((prefix) => pathname.startsWith(prefix));

    useEffect(() => {
        if (!isAuthenticated) return undefined;

        const onKey = (event) => {
            const ctrlK = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
            const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !typingIn(event.target);

            if (!ctrlK && !slash) return;
            if (quiet && !ctrlK) return;

            event.preventDefault();
            setOpen(true);
        };
        const onOpen = () => setOpen(true);

        window.addEventListener('keydown', onKey);
        window.addEventListener('typequest:quickjump', onOpen);

        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('typequest:quickjump', onOpen);
        };
    }, [isAuthenticated, quiet]);

    // Leaving a page closes the box.
    useEffect(() => setOpen(false), [pathname]);

    if (!isAuthenticated || !open) return null;

    return <Box onClose={() => setOpen(false)}/>;
}

function Box({onClose}) {
    const navigate = useNavigate();
    useCurriculum(); // lessons can arrive from the server after the page opens
    const listId = useId();
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const inputRef = useRef(null);

    const everything = useMemo(() => [
        ...getAllLessons().map((lesson) => ({
            label: `Lesson ${lesson.id} · ${lesson.title}`,
            kind: 'Lesson',
            to: `/learn/lesson/${lesson.id}`,
            hay: `lesson ${lesson.id.replace('-', '.')} ${lesson.id} ${lesson.title} ${lesson.levelTitle}`.toLowerCase(),
        })),
        ...GAMES.map((item) => ({...item, kind: 'Game', hay: `game ${item.label}`.toLowerCase()})),
        ...PAGES.map((item) => ({...item, kind: 'Page', hay: `page ${item.label}`.toLowerCase()})),
    ], []);

    const results = useMemo(() => {
        const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

        // With nothing typed, show the places people go most.
        if (!words.length) return [...PAGES.slice(0, 3), ...GAMES.slice(0, 3), ...PAGES.slice(3, 5)]
            .map((item) => everything.find((entry) => entry.to === item.to));

        return everything.filter((entry) => words.every((word) => entry.hay.includes(word))).slice(0, 8);
    }, [query, everything]);

    useEffect(() => {
        const previous = document.activeElement;

        inputRef.current?.focus();

        return () => previous?.focus?.();
    }, []);

    const go = (entry) => {
        if (!entry) return;

        onClose();
        navigate(entry.to);
    };

    const onKeyDown = (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((value) => (results.length ? (value + 1) % results.length : 0));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((value) => (results.length ? (value - 1 + results.length) % results.length : 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            go(results[active]);
        }
    };

    return createPortal(
        <div
            className="qj-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="qj" role="dialog" aria-modal="true" aria-label="Quick jump">
                <input
                    ref={inputRef}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setActive(0);
                    }}
                    onKeyDown={onKeyDown}
                    placeholder="Jump to a lesson, game or page"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={listId}
                    aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
                    aria-label="Quick jump"
                    autoComplete="off"
                    spellCheck={false}
                />

                <ul id={listId} role="listbox">
                    {results.map((entry, index) => (
                        <li
                            key={entry.to}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === active}
                            className={index === active ? 'is-active' : ''}
                            onMouseEnter={() => setActive(index)}
                            onMouseDown={(event) => {
                                event.preventDefault();
                                go(entry);
                            }}
                        >
                            <b>{entry.label}</b>
                            <span>{entry.kind}</span>
                        </li>
                    ))}
                    {!results.length && <li className="qj-empty" role="presentation">Nothing matches “{query}”.</li>}
                </ul>

                <div className="qj-foot">↑ ↓ to move · Enter to open · Esc to close</div>
            </div>
        </div>,
        document.body,
    );
}
