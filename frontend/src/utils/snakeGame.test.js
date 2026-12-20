import {describe, expect, it} from 'vitest';

import {createGame, tick, turn} from './snakeGame';

// A game with a fixed word and the letters placed by hand.
function setup(overrides = {}) {
    const game = createGame({cols: 12, rows: 11, words: ['cat'], decoys: 0, rng: () => 0.5});

    game.snake = [{x: 5, y: 5}, {x: 4, y: 5}, {x: 3, y: 5}];
    game.dir = 'right';
    game.queue = [];
    game.word = 'cat';
    game.index = 0;
    game.tiles = [];

    return Object.assign(game, overrides);
}

describe('Spell Snake rules', () => {
    it('moves one cell per tick', () => {
        const game = setup();

        expect(tick(game).type).toBe('move');
        expect(game.snake[0]).toEqual({x: 6, y: 5});
        expect(game.snake).toHaveLength(3);
    });

    it('ignores a turn straight back into the tail', () => {
        const game = setup();

        expect(turn(game, 'left')).toBe(false);
        expect(turn(game, 'up')).toBe(true);
    });

    it('keeps at most two queued turns', () => {
        const game = setup();

        expect(turn(game, 'up')).toBe(true);
        expect(turn(game, 'left')).toBe(true);
        expect(turn(game, 'down')).toBe(false);
    });

    it('wraps around the walls instead of ending the run', () => {
        const game = setup();

        game.snake = [{x: 11, y: 5}, {x: 10, y: 5}, {x: 9, y: 5}];

        expect(tick(game).type).toBe('move');
        expect(game.snake[0]).toEqual({x: 0, y: 5});

        game.snake = [{x: 5, y: 0}, {x: 5, y: 1}, {x: 5, y: 2}];
        game.dir = 'up';
        tick(game);

        expect(game.snake[0]).toEqual({x: 5, y: 10});
    });

    it('grows when it eats the right letter', () => {
        const game = setup();

        game.tiles = [{x: 6, y: 5, ch: 'c', target: true}];

        expect(tick(game).type).toBe('letter');
        expect(game.index).toBe(1);
        expect(game.snake).toHaveLength(4);
    });

    it('ends the run on a wrong letter', () => {
        const game = setup();

        game.tiles = [{x: 6, y: 5, ch: 'z', target: false}];

        expect(tick(game)).toEqual({type: 'over', reason: 'wrong'});
        expect(game.over).toBe(true);
    });

    it('ends the run when it bites its own tail', () => {
        const game = setup();

        // The head curls round and steps onto a cell the body still occupies.
        game.snake = [{x: 5, y: 5}, {x: 6, y: 5}, {x: 6, y: 4}, {x: 5, y: 4}, {x: 4, y: 4}, {x: 4, y: 5}];
        game.dir = 'right';

        expect(tick(game).reason).toBe('tail');
    });

    it('scores a word when its last letter is eaten', () => {
        const game = setup({words: ['cat', 'dog', 'sun']});

        game.word = 'cat';
        game.index = 2;
        game.tiles = [{x: 6, y: 5, ch: 't', target: true}];

        expect(tick(game).type).toBe('word');
        expect(game.score).toBe(1);
        expect(game.index).toBe(0);
        expect(game.word).not.toBe('cat');
    });
});
