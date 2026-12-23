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

const SCENES = {1: Speed, 2: Racer, 3: Tower, 4: Space, 5: Ninja};

export default function GamePreview({id}) {
    const Scene = SCENES[id];

    return Scene ? <Scene/> : null;
}
