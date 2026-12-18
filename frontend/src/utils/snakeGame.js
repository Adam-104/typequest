// Spell Snake: the rules, with no drawing and no timers, so they are easy to test.
// The snake eats letters in the order they spell a word. A wrong letter or its
// own tail ends the run. Walls wrap around.

export const DIRECTIONS = {
    up: {x: 0, y: -1},
    down: {x: 0, y: 1},
    left: {x: -1, y: 0},
    right: {x: 1, y: 0},
};

const OPPOSITE = {up: 'down', down: 'up', left: 'right', right: 'left'};
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

function randomInt(game, max) {
    return Math.floor(game.rng() * max);
}

function maxWordLength(score) {
    return Math.min(5, 3 + Math.floor(score / 3));
}

function pickWord(game) {
    const limit = maxWordLength(game.score);
    const pool = game.words.filter((word) => word.length <= limit && word !== game.word);

    return pool[randomInt(game, pool.length)];
}

function emptyCells(game) {
    const taken = new Set(game.snake.map((cell) => `${cell.x},${cell.y}`));
    const cells = [];

    for (let y = 0; y < game.rows; y += 1) {
        for (let x = 0; x < game.cols; x += 1) {
            if (!taken.has(`${x},${y}`)) cells.push({x, y});
        }
    }

    return cells;
}

// Puts the next letter on the board (marked as the target) plus a few wrong ones.
function spawnTiles(game) {
    const wanted = game.word[game.index];
    const free = emptyCells(game);
    const decoyLetters = [...LETTERS].filter((letter) => letter !== wanted);
    const tiles = [];

    const take = () => free.splice(randomInt(game, free.length), 1)[0];

    tiles.push({...take(), ch: wanted, target: true});
    for (let i = 0; i < game.decoys && free.length; i += 1) {
        const letter = decoyLetters.splice(randomInt(game, decoyLetters.length), 1)[0];
        tiles.push({...take(), ch: letter, target: false});
    }
    game.tiles = tiles;
}

export function createGame({cols, rows, words, decoys = 3, rng = Math.random}) {
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    const game = {
        cols,
        rows,
        words,
        decoys,
        rng,
        snake: [{x: cx, y: cy}, {x: cx - 1, y: cy}, {x: cx - 2, y: cy}],
        dir: 'right',
        queue: [],
        score: 0,
        word: '',
        index: 0,
        tiles: [],
        over: false,
        reason: '',
    };

    game.word = pickWord(game);
    spawnTiles(game);

    return game;
}

// Queue a turn. Ignores a reversal (straight back into the tail) and repeats.
export function turn(game, direction) {
    const last = game.queue.length ? game.queue[game.queue.length - 1] : game.dir;
    if (direction === last || direction === OPPOSITE[last]) return false;
    if (game.queue.length >= 2) return false;
    game.queue.push(direction);

    return true;
}

// Moves the snake one cell. Returns {type: 'move' | 'letter' | 'word' | 'over'}.
export function tick(game) {
    if (game.over) return {type: 'over'};

    if (game.queue.length) game.dir = game.queue.shift();
    const step = DIRECTIONS[game.dir];
    const head = {x: game.snake[0].x + step.x, y: game.snake[0].y + step.y};

    const end = (reason) => {
        game.over = true;
        game.reason = reason;

        return {type: 'over', reason};
    };

    // The board has no deadly walls: the snake comes out on the opposite side.
    head.x = (head.x + game.cols) % game.cols;
    head.y = (head.y + game.rows) % game.rows;

    // The tail moves away this turn, so it is safe to step onto its cell.
    const body = game.snake.slice(0, -1);
    if (body.some((cell) => cell.x === head.x && cell.y === head.y)) return end('tail');

    const tile = game.tiles.find((item) => item.x === head.x && item.y === head.y);
    if (tile && !tile.target) return end('wrong');

    game.snake.unshift(head);
    if (!tile) {
        game.snake.pop();

        return {type: 'move'};
    }

    // Ate the right letter: the snake grows by one (no pop).
    game.index += 1;
    if (game.index === game.word.length) {
        game.score += 1;
        game.word = pickWord(game);
        game.index = 0;
        spawnTiles(game);

        return {type: 'word'};
    }
    spawnTiles(game);

    return {type: 'letter'};
}
