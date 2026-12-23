import '../styles/game-preview.css';

// A small looping picture of each game, shown on its card. Pure CSS, so it
// costs nothing to load and stands still for people who prefer less motion.
// `warning` is the one-line rule of the game: what makes you lose.
export const GAME_WARNINGS = {
    1: 'Type fast: the clock does not wait.',
    2: 'Type fast or the rivals win the race.',
    3: 'Type fast or the tower falls.',
    4: 'Type fast or your ship is destroyed.',
    5: 'Type fast, but never type a bomb.',
    6: 'Tap fast: time runs out in 45 seconds.',
    7: 'Spell fast: the clock is ticking.',
    8: 'Go slow and right: accuracy comes first.',
    9: 'Type fast or the bar runs out.',
};

const WORDS = {
    3: ['react', 'logic', 'array'],
    4: ['comet', 'orbit'],
    5: ['ninja', 'blade'],
};

function Keys({text}) {
    return text.split('').map((letter, index) => <i key={index} className="gp-key">{letter}</i>);
}

function Speed() {
    return (
        <div className="gp gp-speed">
            <p className="gp-line"><span>the quick brown fox jumps</span></p>
            <p className="gp-line"><span>over the lazy dog today</span></p>
            <b className="gp-clock">00:30</b>
        </div>
    );
}

function Racer() {
    return (
        <div className="gp gp-racer">
            {['a', 'b', 'c', 'd'].map((lane) => (
                <div className="gp-lane" key={lane}>
                    <span className={`gp-car gp-car-${lane}`}/>
                </div>
            ))}
            <span className="gp-flag"/>
        </div>
    );
}

function Tower() {
    return (
        <div className="gp gp-tower">
            <div className="gp-well">
                {WORDS[3].map((word) => (
                    <div className="gp-block" key={word}><Keys text={word}/></div>
                ))}
            </div>
        </div>
    );
}

function Space() {
    return (
        <div className="gp gp-space">
            <span className="gp-enemy gp-enemy-a"><Keys text="comet"/></span>
            <span className="gp-enemy gp-enemy-b"><Keys text="orbit"/></span>
            <span className="gp-beam"/>
            <span className="gp-ship"/>
        </div>
    );
}

function Ninja() {
    return (
        <div className="gp gp-ninja">
            <span className="gp-fruit gp-fruit-a"><i className="gp-orb"/><span className="gp-word"><Keys text="ninja"/></span></span>
            <span className="gp-fruit gp-fruit-b is-bomb"><i className="gp-orb"/><span className="gp-word"><Keys text="bomb"/></span></span>
            <span className="gp-slash"/>
        </div>
    );
}

const MINI_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function MiniKeys({target, colour}) {
    return (
        <div className="gp-kb">
            {MINI_ROWS.map((row) => (
                <div className="gp-kbrow" key={row}>
                    {row.split('').map((key) => (
                        <i key={key} className={'gp-kbkey' + (key === target ? ' is-target' : '') + (colour ? ' is-colour' : '')} data-k={key}/>
                    ))}
                </div>
            ))}
        </div>
    );
}

function KeyMatchScene() {
    return (
        <div className="gp gp-keymatch">
            <span className="gp-bigkey">f</span>
            <MiniKeys target="f"/>
        </div>
    );
}

function BuilderScene() {
    return (
        <div className="gp gp-builder">
            <div className="gp-slots"><b>c</b><b>o</b><b/><b/></div>
            <div className="gp-tiles"><i>e</i><i>d</i></div>
        </div>
    );
}

function FingersScene() {
    return (
        <div className="gp gp-fingers">
            <MiniKeys target="j" colour/>
        </div>
    );
}

function QuickScene() {
    return (
        <div className="gp gp-quick">
            <span className="gp-barwrap"><span className="gp-bar"/></span>
            <span className="gp-qword"><Keys text="train"/></span>
        </div>
    );
}

const SCENES = {1: Speed, 2: Racer, 3: Tower, 4: Space, 5: Ninja, 6: KeyMatchScene, 7: BuilderScene, 8: FingersScene, 9: QuickScene};

export default function GamePreview({id}) {
    const Scene = SCENES[id];

    return Scene ? <Scene/> : null;
}
