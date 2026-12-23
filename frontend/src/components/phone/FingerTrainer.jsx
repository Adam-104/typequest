import {useRef, useState} from 'react';

import usePhoneSession from '../../hooks/usePhoneSession';
import {FINGERS, LEVELS, fingerLabel, fingerOf, nextKey} from '../../utils/phone/keyboard';
import OnScreenKeyboard from './OnScreenKeyboard';
import PhoneShell from './PhoneShell';

const ROUND_LENGTH = 20;

const config = {
    id: 'finger-trainer',
    theme: 'fingers',
    title: 'Finger Trainer',
    gameType: 'FINGER_TRAINER',
    difficulty: 'BEGINNER',
    pitch: 'Learn which finger presses which key. The right key lights up and the keys are coloured by finger.',
    rules: [
        'Pick a level, then tap the glowing key. 20 keys make one round.',
        'The colour shows the finger. Rest your fingers on the home row and reach from there.',
        'There is no timer. Aim for 100% accuracy, speed comes with practice.',
    ],
    endings: {complete: 'Round complete'},
};

const FINGER_IDS = Object.keys(FINGERS);

export default function FingerTrainer() {
    const session = usePhoneSession(config);
    const {view, status} = session;

    const [level, setLevel] = useState('home');
    const [target, setTarget] = useState('f');
    const [done, setDone] = useState(0);
    const [wrong, setWrong] = useState(null);
    const wrongTimer = useRef(null);

    function begin() {
        setDone(0);
        setWrong(null);
        setTarget(nextKey(LEVELS[level].keys, ''));
        session.start();
    }

    function press(key) {
        if (status !== 'playing') return;

        if (key === target) {
            const count = done + 1;

            session.hit(10);
            setDone(count);

            if (count >= ROUND_LENGTH) {
                session.finish('complete');
            } else {
                setTarget(nextKey(LEVELS[level].keys, target));
            }
        } else {
            session.miss();
            setWrong(key);
            clearTimeout(wrongTimer.current);
            wrongTimer.current = setTimeout(() => setWrong(null), 350);
        }
    }

    const alert = wrong
        ? {danger: true, text: `That is ${fingerLabel(wrong).toLowerCase()}. Find the glowing key.`}
        : {text: 'Go slowly and tap the key with the right finger. Accuracy first, speed later.'};

    const stats = [
        {label: 'Score', value: view.score},
        {label: 'Keys', value: `${done}/${ROUND_LENGTH}`},
        {label: 'Streak', value: view.streak},
        {label: 'Level', value: LEVELS[level].label},
    ];

    const levelPicker = (
        <fieldset className="ph-levels">
            <legend>Level</legend>

            {Object.entries(LEVELS).map(([id, item]) => (
                <label key={id} className={level === id ? 'ph-level is-on' : 'ph-level'}>
                    <input
                        type="radio"
                        name="finger-level"
                        value={id}
                        checked={level === id}
                        onChange={() => setLevel(id)}
                    />
                    <strong>{item.label}</strong>
                    <span>{item.blurb}</span>
                </label>
            ))}
        </fieldset>
    );

    return (
        <PhoneShell
            config={config}
            session={session}
            stats={stats}
            alert={alert}
            startExtra={levelPicker}
            onStart={begin}
            resultRows={(result) => [
                ['Level', LEVELS[level].label],
                ['Correct taps', result.correct],
                ['Wrong taps', result.wrong],
                ['Accuracy', `${result.accuracy}%`],
                ['Time', `${result.seconds}s`],
            ]}
        >
            <div className="ph-stage">
                <div className="ph-target">
                    <span className="kc-key ph-bigkey" data-finger={fingerOf(target)}>{target}</span>
                </div>

                <p className="ph-lesson" aria-live="polite">
                    Use your <strong>{fingerLabel(target).toLowerCase()}</strong>
                </p>

                <ul className="ph-legend" aria-label="Finger colours">
                    {FINGER_IDS.map((id) => (
                        <li key={id} data-finger={id} className={id === fingerOf(target) ? 'is-on' : ''}>
                            {FINGERS[id].label.replace(' finger', '')}
                        </li>
                    ))}
                </ul>
            </div>

            <OnScreenKeyboard
                onPress={press}
                highlight={target}
                wrong={wrong}
                fingers
                disabled={status !== 'playing'}
            />
        </PhoneShell>
    );
}
