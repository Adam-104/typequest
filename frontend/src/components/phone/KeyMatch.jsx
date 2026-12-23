import {useRef, useState} from 'react';

import usePhoneSession from '../../hooks/usePhoneSession';
import {fingerLabel, nextKey, poolForStreak} from '../../utils/phone/keyboard';
import {multiplierOf} from '../../utils/phone/tally';
import OnScreenKeyboard from './OnScreenKeyboard';
import PhoneShell, {formatTime} from './PhoneShell';

const config = {
    id: 'key-match',
    theme: 'keymatch',
    title: 'Key Match',
    gameType: 'KEY_MATCH',
    difficulty: 'BEGINNER',
    duration: 45,
    pitch: 'A letter appears. Tap the same key before the time runs out.',
    rules: [
        'Tap the key that matches the big letter. You have 45 seconds.',
        'Right taps build a streak and a score multiplier up to ×5. A wrong tap breaks the streak.',
        'You start on the home row. More rows are added as your streak grows.',
    ],
    endings: {time: 'Time is up'},
};

const START_KEY = 'f';

export default function KeyMatch() {
    const session = usePhoneSession(config);
    const {view, status} = session;

    const [target, setTarget] = useState(START_KEY);
    const [wrong, setWrong] = useState(null);
    const [lesson, setLesson] = useState(null);
    const wrongTimer = useRef(null);

    function begin() {
        setTarget(nextKey(poolForStreak(0), ''));
        setWrong(null);
        setLesson(null);
        session.start();
    }

    function press(key) {
        if (status !== 'playing') return;

        if (key === target) {
            const streak = view.streak + 1;

            session.hit(10);
            setLesson(null);
            setTarget(nextKey(poolForStreak(streak), target));
        } else {
            session.miss();
            setWrong(key);
            // Say which finger presses the key they were meant to find.
            setLesson(`${target.toUpperCase()}: use your ${fingerLabel(target).toLowerCase()}.`);
            clearTimeout(wrongTimer.current);
            wrongTimer.current = setTimeout(() => setWrong(null), 350);
        }
    }

    const alert = view.timeLeft !== null && view.timeLeft <= 10 && status === 'playing'
        ? {danger: true, text: `${Math.ceil(view.timeLeft)} seconds left! Tap fast, but tap the right key.`}
        : view.streak === 0 && view.wrong > 0
            ? {danger: true, text: 'Streak lost! Find the matching key and tap it.'}
            : {text: 'Tap fast before time runs out. A wrong tap breaks your streak.'};

    const stats = [
        {label: 'Score', value: view.score},
        {label: 'Time', value: formatTime(view.timeLeft ?? config.duration), urgent: view.timeLeft !== null && view.timeLeft <= 10},
        {label: 'Streak', value: `${view.streak}`},
        {label: 'Multiplier', value: `×${multiplierOf(view.streak)}`},
    ];

    return (
        <PhoneShell
            config={config}
            session={session}
            stats={stats}
            alert={alert}
            onStart={begin}
            resultRows={(result) => [
                ['Correct taps', result.correct],
                ['Wrong taps', result.wrong],
                ['Best streak', result.bestStreak],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            <div className="ph-stage">
                <div className="ph-target" data-wrong={wrong !== null} aria-live="polite">
                    <span className="kc-key ph-bigkey" aria-label={`Tap ${target}`}>{target}</span>
                </div>

                <p className="ph-lesson" aria-live="polite">{lesson ?? 'Find this key.'}</p>
            </div>

            <OnScreenKeyboard
                onPress={press}
                wrong={wrong}
                disabled={status !== 'playing'}
            />
        </PhoneShell>
    );
}
