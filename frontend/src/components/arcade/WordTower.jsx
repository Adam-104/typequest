import {useMemo} from 'react';

import useArcadeSession from '../../hooks/useArcadeSession';
import {targetOf} from '../../utils/games/common';
import {TOWER_RULES, createTower, tickTower, typeTower} from '../../utils/games/tower';
import ArcadeShell, {Keys} from './ArcadeShell';

const rules = {create: createTower, tick: tickTower, type: typeTower};

const config = {
    id: 'word-survival',
    theme: 'survival',
    title: 'Word Survival',
    gameType: 'WORD_SURVIVAL',
    difficulty: 'INTERMEDIATE',
    pitch: 'Words pile up into a tower. Clear blocks faster than they land, or the tower falls.',
    rules: [
        'New blocks land on top of the tower. Type a block\u2019s word to remove it.',
        'If the tower reaches the ceiling (8 blocks) it falls and the game ends.',
        'Every 20 seconds a rush drops two blocks at once. Hold on for 3 minutes to win.',
    ],
    endings: {time: 'Tower held', resource: 'Tower fell'},
};

const sfx = {
    clear(play, view, step) {
        play('hit', {step});
    },
    miss(play) {
        play('thud');
    },
};

const clock = (seconds) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export default function WordTower() {
    const session = useArcadeSession(rules, config);
    const {view, input} = session;

    const target = targetOf(view.stack, input);
    const height = view.stack.length;
    const danger = height >= TOWER_RULES.warnAt;
    const heightLevel = height >= TOWER_RULES.warnAt ? 'low' : height >= 4 ? 'mid' : 'high';

    const stats = [
        {label: 'Score', value: view.score},
        {
            label: 'Tower',
            value: `${Math.min(height, TOWER_RULES.maxRows)} / ${TOWER_RULES.maxRows}`,
            urgent: danger,
            meter: {percent: (Math.min(height, TOWER_RULES.maxRows) / TOWER_RULES.maxRows) * 100, level: heightLevel},
        },
        {
            label: 'Held for',
            value: clock(TOWER_RULES.duration - view.timeLeft),
            note: `Goal ${clock(TOWER_RULES.duration)}`,
        },
        {label: 'Blocks cleared', value: view.destroyed},
    ];

    const alert = danger
        ? {danger: true, text: `The tower is ${height} of ${TOWER_RULES.maxRows} blocks high. Clear blocks now or it falls!`}
        : {text: 'Type fast or the tower falls. Blocks keep landing, so do not let them pile up.'};

    const targets = useMemo(() => (current) => current.stack.map((block) => block.text), []);

    // Blocks sit on the floor from the bottom; the ceiling is row 8.
    return (
        <ArcadeShell
            config={config}
            session={session}
            stats={stats}
            sfx={sfx}
            alert={alert}
            scene={danger ? 'sc-tower is-danger' : 'sc-tower'}
            targets={targets}
            hint="A block is removed as soon as you finish its word. Enter clears the box."
            resultRows={(result) => [
                ['Blocks cleared', result.destroyed],
                ['Tallest tower', `${result.peak} / ${TOWER_RULES.maxRows}`],
                ['Held for', clock(result.survived)],
                ['Speed', `${result.wpm} WPM`],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            {view.missTick > 0 && <div key={view.missTick} className="kc-flash" aria-hidden="true"/>}

            <div className="tw-well">
                <div className="tw-ceiling" aria-hidden="true"><span>ceiling</span></div>

                <div className="tw-stack">
                    {view.stack.map((block) => {
                        const isTarget = target?.id === block.id;

                        return (
                            <div
                                key={block.id}
                                className={
                                    'tw-block'
                                    + (isTarget ? ' is-target' : '')
                                    + (input && !isTarget ? ' is-dim' : '')
                                }
                            >
                                <Keys text={block.text} typed={isTarget ? input.length : 0}/>
                            </div>
                        );
                    })}
                </div>

                <div className="tw-floor" aria-hidden="true"/>
            </div>

            {view.pops.map((pop) => (
                <span key={pop.id} className="kc-pop tw-pop" aria-hidden="true">{pop.text}</span>
            ))}
        </ArcadeShell>
    );
}
