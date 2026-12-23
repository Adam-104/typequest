import {useMemo} from 'react';

import useArcadeSession from '../../hooks/useArcadeSession';
import {targetOf} from '../../utils/games/common';
import {NINJA_RULES, createNinja, multiplierOf, tickNinja, typeNinja} from '../../utils/games/ninja';
import ArcadeShell, {Keys} from './ArcadeShell';

// A touch keyboard is slower than a real one, so on small screens the words
// are thrown more slowly and fewer at a time.
const pace = () => (typeof window !== 'undefined' && window.innerWidth <= 700 ? 1.6 : 1.15);

const rules = {create: () => createNinja({pace: pace()}), tick: tickNinja, type: typeNinja};

const config = {
    id: 'ninja-word-strike',
    theme: 'ninja',
    title: 'Ninja Word Strike',
    gameType: 'NINJA_WORD_STRIKE',
    difficulty: 'ADVANCED',
    pitch: 'Words are thrown into the air. Slice them before they fall. Leave the bombs alone.',
    rules: [
        'Type a word while it is in the air to slice it. Each slice in a row raises the multiplier up to \u00d75.',
        'A word that falls to the ground costs a life and breaks the chain.',
        'Bombs have a word too. Do NOT type it: slicing a bomb costs a life. Let bombs fall.',
    ],
    endings: {time: 'Training complete', resource: 'Out of lives'},
};

const sfx = {
    clear(play, view, step) {
        play('slash', {step});
        setTimeout(() => play('hit', {step}), 60);
    },
    miss(play) {
        play('thud');
        setTimeout(() => play('life'), 160);
    },
};

export default function NinjaStrike() {
    const session = useArcadeSession(rules, config);
    const {view, input} = session;

    const target = targetOf(view.items, input);
    const multiplier = multiplierOf(view.combo);
    const timePercent = (view.timeLeft / NINJA_RULES.duration) * 100;

    const stats = [
        {label: 'Score', value: view.score},
        {
            label: 'Time',
            value: `${Math.ceil(view.timeLeft)}s`,
            urgent: view.timeLeft <= 10,
            meter: {percent: timePercent, level: view.timeLeft <= 10 ? 'low' : 'high'},
        },
        {
            label: 'Lives',
            value: (
                <span
                    className="kc-lives"
                    aria-label={`${view.lives} of ${NINJA_RULES.lives} lives left`}
                >
                    {Array.from({length: NINJA_RULES.lives}, (_, index) => (
                        <span
                            key={index}
                            className={index < view.lives ? 'kc-key kc-heart' : 'kc-key kc-heart is-typed is-lost'}
                        >
                            ♥
                        </span>
                    ))}
                </span>
            ),
        },
        {
            label: 'Chain',
            value: `\u00d7${multiplier}`,
            note: view.combo > 0 ? `${view.combo} in a row` : 'No chain yet',
        },
    ];

    const bombUp = view.items.some((item) => item.bomb);
    const alert = view.lives === 1
        ? {danger: true, text: 'Last life! Type fast, and do not type any bomb word.'}
        : bombUp
            ? {danger: true, text: 'A bomb is in the air. Do NOT type its word. Let it fall.'}
            : view.timeLeft <= 10
                ? {danger: true, text: `${Math.ceil(view.timeLeft)} seconds left. Keep the chain going!`}
                : {text: 'Type fast before the words hit the ground. Never type a bomb word.'};

    const targets = useMemo(() => (current) => current.items.map((item) => item.text), []);

    return (
        <ArcadeShell
            config={config}
            session={session}
            stats={stats}
            sfx={sfx}
            alert={alert}
            scene="sc-ninja"
            targets={targets}
            hint="Words are sliced the moment you finish them. Enter clears the box."
            resultRows={(result) => [
                ['Words sliced', result.destroyed],
                ['Longest chain', result.bestCombo],
                ['Bombs sliced', result.bombsHit],
                ['Speed', `${result.wpm} WPM`],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            {view.missTick > 0 && <div key={view.missTick} className="kc-flash" aria-hidden="true"/>}

            <div className="nj-ground" aria-hidden="true"/>

            {view.items.map((item) => {
                const isTarget = target?.id === item.id;

                return (
                    <div
                        key={item.id}
                        className={
                            'nj-item'
                            + (item.bomb ? ' is-bomb' : '')
                            + (isTarget ? ' is-target' : '')
                            + (input && !isTarget ? ' is-dim' : '')
                        }
                        style={{'--x': `${item.x}%`, top: `${item.y}%`, '--w': item.text.length}}
                    >
                        <span className="nj-orb" aria-hidden="true">
                            {item.bomb && <i className="nj-fuse"/>}
                        </span>
                        <div className="nj-word">
                            <Keys text={item.text} typed={isTarget ? input.length : 0}/>
                        </div>
                        {item.bomb && <span className="nj-warn">don{'\u2019'}t type</span>}
                    </div>
                );
            })}

            {view.slashes.map((slash) => (
                <span
                    key={slash.id}
                    className={slash.bomb ? 'nj-slash is-bomb' : 'nj-slash'}
                    style={{left: `${slash.x}%`, top: `${slash.y}%`, '--angle': `${slash.angle}deg`}}
                    aria-hidden="true"
                />
            ))}

            {view.pops.map((pop) => (
                <span
                    key={pop.id}
                    className={pop.bad ? 'kc-pop is-bad' : 'kc-pop'}
                    style={{left: `${pop.x}%`, top: `${pop.y}%`}}
                    aria-hidden="true"
                >
                    {pop.text}
                </span>
            ))}
        </ArcadeShell>
    );
}
