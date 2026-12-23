import {useEffect, useRef, useState} from 'react';

import usePhoneSession from '../../hooks/usePhoneSession';
import {QUICK_WORDS, quickRound} from '../../utils/phone/words';
import PhoneShell, {formatTime} from './PhoneShell';

const config = {
    id: 'quick-fire',
    theme: 'quickfire',
    title: 'Quick Fire',
    gameType: 'QUICK_FIRE',
    difficulty: 'INTERMEDIATE',
    duration: 30,
    pitch: 'One word at a time. Type it before its timer bar runs out.',
    rules: [
        'Type the word with your keyboard. Each word has its own timer bar.',
        'A letter that does not match is rejected and breaks your streak.',
        'Words get longer as you go. 30 seconds in total.',
    ],
    endings: {time: 'Time is up'},
};

function pickWord(pool, previous) {
    const choices = pool.filter((word) => word !== previous);

    return choices[Math.floor(Math.random() * choices.length)];
}

export default function QuickFire() {
    const session = usePhoneSession(config);
    const {view, status} = session;

    const inputRef = useRef(null);
    const [word, setWord] = useState(QUICK_WORDS.short[0]);
    const [seconds, setSeconds] = useState(5);
    const [input, setInput] = useState('');
    const [left, setLeft] = useState(1);
    const [bad, setBad] = useState(false);
    const [done, setDone] = useState(0);
    const startedRef = useRef(0);

    function load(count, previous) {
        const round = quickRound(count);

        setWord(pickWord(round.pool, previous));
        setSeconds(round.seconds);
        setInput('');
        setLeft(1);
        startedRef.current = Date.now();
    }

    function begin() {
        setDone(0);
        load(0, '');
        session.start();
    }

    useEffect(() => {
        if (status === 'playing') inputRef.current?.focus();
    }, [status]);

    // Each word has its own bar.
    useEffect(() => {
        if (status !== 'playing') return undefined;

        const timer = setInterval(() => {
            const remaining = 1 - (Date.now() - startedRef.current) / 1000 / seconds;

            if (remaining <= 0) {
                session.miss();
                load(done, word);
            } else {
                setLeft(remaining);
            }
        }, 50);

        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, seconds, word, done]);

    function change(event) {
        if (status !== 'playing') return;

        const value = event.target.value.toLowerCase().replace(/[^a-z]/g, '');

        if (value.length < input.length) {
            setInput(value);

            return;
        }

        if (!word.startsWith(value)) {
            session.miss();
            setBad(true);
            setTimeout(() => setBad(false), 250);

            return;
        }

        if (value.length > input.length) session.hit(5);

        if (value === word) {
            // A finished word earns a bonus, and a little time back.
            session.hit(word.length * 3);
            setDone(done + 1);
            load(done + 1, word);
        } else {
            setInput(value);
        }
    }

    const low = left < 0.3 && status === 'playing';
    const alert = low
        ? {danger: true, text: 'Almost out of time for this word! Type it now.'}
        : {text: 'Type fast before the bar runs out. A wrong letter breaks your streak.'};

    const stats = [
        {label: 'Score', value: view.score},
        {label: 'Time', value: formatTime(view.timeLeft ?? config.duration), urgent: view.timeLeft !== null && view.timeLeft <= 8},
        {label: 'Words', value: done},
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
                ['Words typed', done],
                ['Correct letters', result.correct],
                ['Mistakes', result.wrong],
                ['Speed', `${result.wpm} WPM`],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            <div className="ph-stage ph-stage--quick">
                <div className="ph-bar" aria-hidden="true" data-low={low}>
                    <div className="ph-bar-fill" style={{width: `${Math.max(0, left) * 100}%`}}/>
                </div>

                <p className="ph-word" data-bad={bad} aria-live="polite">
                    {word.split('').map((letter, index) => (
                        <span key={index} className={index < input.length ? 'kc-key ph-letter is-typed' : 'kc-key ph-letter'}>
                            {letter}
                        </span>
                    ))}
                </p>

                <input
                    ref={inputRef}
                    className="kc-input ph-input"
                    type="text"
                    value={input}
                    onChange={change}
                    disabled={status !== 'playing'}
                    placeholder={status === 'playing' ? 'Type the word…' : 'Start to type'}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    aria-label="Type the word shown above"
                />
            </div>
        </PhoneShell>
    );
}
