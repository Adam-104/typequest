import {useMemo} from 'react';

import useArcadeSession from '../../hooks/useArcadeSession';
import {targetOf} from '../../utils/games/common';
import {SPACE_RULES, createSpace, tickSpace, typeSpace} from '../../utils/games/space';
import ArcadeShell, {Keys} from './ArcadeShell';

const rules = {create: createSpace, tick: tickSpace, type: typeSpace};

const config = {
    id: 'space-mission',
    theme: 'space',
    title: 'Space Mission',
    gameType: 'SPACE_MISSION',
    difficulty: 'BEGINNER',
    pitch: 'Defend your ship. Type an enemy\u2019s name to fire the laser at it.',
    rules: [
        'Enemies come down five lanes. Type a name to shoot it.',
        'A ship that reaches you costs 15% hull, a boss costs 45%. Every kill repairs 3%.',
        'Every 8 kills a boss arrives with a long name. Destroy 3 bosses to win.',
    ],
    endings: {complete: 'Mission complete', resource: 'Hull breached'},
};

const sfx = {
    clear(play) {
        play('laser');
        setTimeout(() => play('explode'), 70);
    },
    miss(play) {
        play('thud');
        setTimeout(() => play('life'), 160);
    },
};

function Ship() {
    return (
        <svg className="sp-ship" viewBox="0 0 60 70" aria-hidden="true">
            <path d="M30 4 L44 44 L30 38 L16 44 Z" className="sp-hull"/>
            <path d="M16 44 L4 62 L20 54 Z M44 44 L56 62 L40 54 Z" className="sp-wing"/>
            <circle cx="30" cy="24" r="4" className="sp-glass"/>
            <path d="M25 52 L30 68 L35 52 Z" className="sp-flame"/>
        </svg>
    );
}

function Rock({boss}) {
    return (
        <svg className={boss ? 'sp-rock is-boss' : 'sp-rock'} viewBox="0 0 40 34" aria-hidden="true">
            <path d="M6 12 L14 3 L27 4 L36 13 L34 25 L24 32 L11 30 L4 22 Z"/>
            <circle cx="15" cy="14" r="3"/>
            <circle cx="26" cy="22" r="2.4"/>
        </svg>
    );
}

export default function SpaceMission() {
    const session = useArcadeSession(rules, config);
    const {view, input, status} = session;

    const target = targetOf(view.enemies, input);
    const hullLevel = view.hull > 50 ? 'high' : view.hull > 25 ? 'mid' : 'low';

    const stats = [
        {label: 'Score', value: view.score},
        {
            label: 'Hull',
            value: `${view.hull}%`,
            meter: {percent: view.hull, level: hullLevel},
        },
        {
            label: 'Boss fights',
            value: `${view.bossesDown} / ${SPACE_RULES.bosses}`,
            note: view.enemies.some((enemy) => enemy.boss) ? 'Boss incoming' : `Wave ${view.wave}`,
        },
        {label: 'Kills', value: view.destroyed},
    ];

    const bossNear = view.enemies.some((enemy) => enemy.boss);
    const alert = view.hull <= 40
        ? {danger: true, text: `Hull at ${view.hull}%! Type faster or your ship will be destroyed.`}
        : bossNear
            ? {danger: true, text: 'A boss is coming. Type its whole name before it reaches you.'}
            : {text: 'Type fast or your ship is destroyed. Every ship that lands damages the hull.'};

    const targets = useMemo(() => (current) => current.enemies.map((enemy) => enemy.text), []);

    return (
        <ArcadeShell
            config={config}
            session={session}
            stats={stats}
            sfx={sfx}
            alert={alert}
            scene="sc-space"
            targets={targets}
            hint="A name fires as soon as you finish it. Enter clears the box."
            resultRows={(result) => [
                ['Ships destroyed', result.destroyed],
                ['Bosses beaten', `${result.bossesDown} / ${SPACE_RULES.bosses}`],
                ['Speed', `${result.wpm} WPM`],
                ['Accuracy', `${result.accuracy}%`],
            ]}
        >
            {view.missTick > 0 && <div key={view.missTick} className="kc-flash" aria-hidden="true"/>}

            {/* Laser beams: from the ship to what was hit, and to the locked target. */}
            <svg className="sp-beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {target && status === 'playing' && (
                    <line
                        className="sp-lock"
                        x1="50" y1="88" x2={target.x} y2={target.y}
                    />
                )}
                {view.shots.map((shot) => (
                    <line
                        key={shot.id}
                        className="sp-shot"
                        x1="50" y1="88" x2={shot.x} y2={shot.y}
                    />
                ))}
            </svg>

            {view.enemies.map((enemy) => {
                const isTarget = target?.id === enemy.id;

                return (
                    <div
                        key={enemy.id}
                        className={
                            'sp-enemy'
                            + (enemy.boss ? ' is-boss' : '')
                            + (isTarget ? ' is-target' : '')
                            + (input && !isTarget ? ' is-dim' : '')
                            + (enemy.y > SPACE_RULES.landAt - 18 ? ' is-near' : '')
                        }
                        style={{'--x': `${enemy.x}%`, top: `${enemy.y}%`, '--w': enemy.text.length}}
                    >
                        {enemy.boss && <span className="sp-boss-tag">Boss</span>}
                        <Rock boss={enemy.boss}/>
                        <div className="sp-word">
                            <Keys text={enemy.text} typed={isTarget ? input.length : 0}/>
                        </div>
                    </div>
                );
            })}

            {view.pops.map((pop) => (
                <span key={pop.id} className="kc-pop" style={{left: `${pop.x}%`, top: `${pop.y}%`}} aria-hidden="true">
                    {pop.text}
                </span>
            ))}

            <Ship/>
        </ArcadeShell>
    );
}
