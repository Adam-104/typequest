import {useEffect, useRef, useState} from 'react';

import usePhoneSession from '../../hooks/usePhoneSession';
import {BUILDER_WORDS, scramble, shuffle} from '../../utils/phone/words';
import PhoneShell, {formatTime} from './PhoneShell';

const config = {
    id: 'word-builder',
    theme: 'builder',
    title: 'Word Builder',
    gameType: 'WORD_BUILDER',
    difficulty: 'BEGINNER',
    duration: 60,
    pitch: 'The letters of a word are mixed up. Tap them in the right order to spell it.',
    rules: [
        'Read the clue, then tap the letters in order. A wrong letter shakes and breaks your streak.',
        'Finish as many words as you can in 60 seconds.',
        'Stuck? After a few seconds the next letter glows. Skip a word if you must.',
    ],
    endings: {time: 'Time is up'},
};

const HINT_AFTER_MS = 6000;

const unique = BUILDER_WORDS.filter(([word], index, all) => all.findIndex(([other]) => other === word) === index);

function newRound(queue) {
    const [word, clue] = queue[0];

    return {word, clue, tiles: scramble(word).map((letter, id) => ({id, letter, used: false})), placed: 0};
}

export default function WordBuilder() {
    const session = usePhoneSession(config);
    const {view, status} = session;

    const queueRef = useRef(shuffle(unique));
    const [round, setRound] = useState(() => newRound(queueRef.current));
    const [shake, setShake] = useState(null);
    const [hint, setHint] = useState(false);
    const [words, setWords] = useState(0);

    function nextWord() {
        queueRef.current = [...queueRef.current.slice(1), queueRef.current[0]];
        setRound(newRound(queueRef.current));
        setHint(false);
    }

    function begin() {
        queueRef.current = shuffle(unique);
        setRound(newRound(queueRef.current));
        setWords(0);
        setHint(false);
        session.start();
    }

    // Light up the next letter if the player has been stuck for a while.
    useEffect(() => {
        if (status !== 'playing') return undefined;

        setHint(false);

        const timer = setTimeout(() => setHint(true), HINT_AFTER_MS);

        return () => clearTimeout(timer);
    }, [status, round.word, round.placed]);

    function tap(tile) {
        if (status !== 'playing' || tile.used) return;

        const wanted = round.word[round.placed];

        if (tile.letter === wanted) {
            const placed = round.placed + 1;

            session.hit(10);
            setRound((current) => ({
                ...current,
                placed,
                tiles: current.tiles.map((item) => (item.id === tile.id ? {...item, used: true} : item)),
            }));

            if (placed === round.word.length) {
                // A finished word is worth a bonus.
                session.hit(round.word.length * 5);
                setWords((count) => count + 1);
                setTimeout(nextWord, 450);
            }
        } else {
            session.miss();
            setShake(tile.id);
            setTimeout(() => setShake(null), 350);
        }
    }

    function skip() {
        if (status !== 'playing') return;

        session.miss();
        nextWord();
    }

    // The tile that holds the next correct letter (the first unused one).
    const hintTile = hint
        ? round.tiles.find((tile) => !tile.used && tile.letter === round.word[round.placed])
        : null;

    const low = view.timeLeft !== null && view.timeLeft <= 10 && status === 'playing';
    const alert = low
        ? {danger: true, text: `${Math.ceil(view.timeLeft)} seconds left! Finish the word, then the next.`}
        : {text: 'Spell fast before the time runs out. Wrong letters break your streak.'};

    const stats = [
        {label: 'Score', value: view.score},
        {label: 'Time', value: formatTime(view.timeLeft ?? config.duration), urgent: low},
        {label: 'Words', value: words},
        {label: 'Streak', value: view.streak},
    ];

    return (
        <PhoneShell
            config={config}
            session={session}
            stats={stats}
            alert={alert}
            onStart={begin}
            resultRows={(result) => [
                ['Words spelled', words],
                ['Correct letters', result.correct],
                ['Wrong taps', result.wrong],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            <div className="ph-stage ph-stage--builder">
                <p className="ph-clue">{round.clue}</p>

                <div className="ph-slots" aria-label={`Word of ${round.word.length} letters`}>
                    {round.word.split('').map((letter, index) => (
                        <span key={index} className={index < round.placed ? 'ph-slot is-filled' : 'ph-slot'}>
                            {index < round.placed ? letter : ''}
                        </span>
                    ))}
                </div>

                <div className="ph-tiles" role="group" aria-label="Letters to tap">
                    {round.tiles.map((tile) => (
                        <button
                            key={tile.id}
                            type="button"
                            className={
                                'ph-tile'
                                + (tile.used ? ' is-used' : '')
                                + (shake === tile.id ? ' is-wrong' : '')
                                + (hintTile?.id === tile.id ? ' is-target' : '')
                            }
                            disabled={status !== 'playing' || tile.used}
                            onPointerDown={(event) => {
                                event.preventDefault();
                                tap(tile);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    tap(tile);
                                }
                            }}
                        >
                            {tile.letter}
                        </button>
                    ))}
                </div>

                <button type="button" className="kc-btn kc-btn--ghost kc-btn--sm" onClick={skip} disabled={status !== 'playing'}>
                    Skip word
                </button>
            </div>
        </PhoneShell>
    );
}
