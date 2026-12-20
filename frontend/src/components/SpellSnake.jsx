import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {commonWords} from '../data/words.js';
import useSound from '../hooks/useSound';
import {createGame, tick, turn} from '../utils/snakeGame.js';
import {playSound} from '../utils/soundEngine.js';
import '../styles/snake.css';

// Spell Snake: steer the snake to eat the letters that spell the word.
// Works offline, so it can be played while the free server is still asleep.
//   Computers: arrow keys or W A S D.   Phones and tablets: swipe on the board.

const BEST_KEY = 'typequest_snake_best';
const WORDS = commonWords.filter((word) => /^[a-z]{3,5}$/.test(word));
const GREEN = '#3f7d4e';

const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
};

function readBest() {
    try {
        return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
        return 0;
    }
}

function saveBest(value) {
    try {
        localStorage.setItem(BEST_KEY, String(value));
    } catch {
        // Private mode: the best score just isn't remembered.
    }
}

function palette() {
    const css = getComputedStyle(document.documentElement);
    const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;

    return {
        ink: read('--ink', '#201b15'),
        muted: read('--muted', '#695f50'),
        ribbon: read('--ribbon', '#b3321f'),
        sheet: read('--sheet', '#fbf7ea'),
        snake: '#264a76',
    };
}

// Wide containers get a wide board; narrow ones (phones, the login card) a tall one.
function layoutFor(width) {
    if (width >= 640) return {cols: 24, rows: 10, cell: 30, decoys: 4};
    const cell = Math.max(24, Math.min(34, Math.floor(width / 12)));

    return {cols: 12, rows: 11, cell, decoys: 3};
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function draw(ctx, game, layout, colors, started, hint) {
    const {cols, rows, cell} = layout;
    ctx.clearRect(0, 0, cols * cell, rows * cell);

    ctx.strokeStyle = colors.muted;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < cols; x += 1) {
        ctx.moveTo(x * cell, 0);
        ctx.lineTo(x * cell, rows * cell);
    }
    for (let y = 1; y < rows; y += 1) {
        ctx.moveTo(0, y * cell);
        ctx.lineTo(cols * cell, y * cell);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    const pad = 2;
    game.snake.forEach((part, i) => {
        ctx.fillStyle = i === 0 ? colors.ink : colors.snake;
        roundRect(ctx, part.x * cell + pad, part.y * cell + pad, cell - pad * 2, cell - pad * 2, 6);
        ctx.fill();
        if (i === 0) {
            ctx.strokeStyle = colors.snake;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = colors.sheet;
            ctx.font = `700 ${Math.round(cell * 0.5)}px "Courier Prime", "Courier New", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('T', part.x * cell + cell / 2, part.y * cell + cell / 2 + 1);
        }
    });

    for (const tile of game.tiles) {
        ctx.fillStyle = tile.target ? GREEN : colors.ribbon;
        roundRect(ctx, tile.x * cell + pad, tile.y * cell + pad, cell - pad * 2, cell - pad * 2, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = `700 ${Math.round(cell * 0.52)}px "Courier Prime", "Courier New", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tile.ch, tile.x * cell + cell / 2, tile.y * cell + cell / 2 + 1);
    }

    if (!started) {
        ctx.fillStyle = colors.muted;
        ctx.font = `700 ${Math.round(cell * 0.5)}px "Courier Prime", "Courier New", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(hint, (cols * cell) / 2, rows * cell - cell * 0.9);
    }
}

function isTyping(target) {
    return target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

// A dim layer over the board with "Paused" in the middle.
function drawPaused(ctx) {
    const {width, height} = ctx.canvas;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(30, 25, 20, 0.62)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#fff8e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(height / 9)}px "Courier Prime", monospace`;
    ctx.fillText('Paused', width / 2, height / 2 - height / 14);
    ctx.font = `700 ${Math.round(height / 17)}px "Courier Prime", monospace`;
    ctx.fillText('Space to resume', width / 2, height / 2 + height / 12);
    ctx.restore();
}

export default function SpellSnake({onActiveChange}) {
    const holderRef = useRef(null);
    const canvasRef = useRef(null);
    const gameRef = useRef(null);
    const bestRef = useRef(readBest());
    const [layout, setLayout] = useState(null);
    const [state, setState] = useState('idle'); // idle | playing | over
    const [paused, setPaused] = useState(false);
    const pauseRef = useRef(null);
    const [hud, setHud] = useState({score: 0, word: '', index: 0, length: 3});
    const [summary, setSummary] = useState({score: 0, best: bestRef.current, reason: ''});
    const {enabled: soundOn, toggle: toggleSound} = useSound();
    const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    const hint = touch ? 'Swipe on the board to steer' : 'Arrow keys or W A S D to steer';

    const sync = useCallback((game) => {
        setHud({score: game.score, word: game.word, index: game.index, length: game.snake.length});
    }, []);

    // Measure the space once, so the board fits and never changes mid-game.
    useLayoutEffect(() => {
        setLayout(layoutFor(holderRef.current.getBoundingClientRect().width));
    }, []);

    // A fresh board (shown before the first run and ready to play).
    useEffect(() => {
        if (!layout) return;
        gameRef.current = createGame({...layout, words: WORDS});
        sync(gameRef.current);
    }, [layout, sync]);

    useEffect(() => {
        onActiveChange?.(state === 'playing');
    }, [state, onActiveChange]);

    // Size the canvas for sharp drawing on high-density screens.
    useEffect(() => {
        if (!layout) return;
        const canvas = canvasRef.current;
        const ratio = window.devicePixelRatio || 1;
        canvas.width = layout.cols * layout.cell * ratio;
        canvas.height = layout.rows * layout.cell * ratio;
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    }, [layout]);

    // Still frames: before the first run and after a crash.
    useEffect(() => {
        if (!layout || state === 'playing' || !gameRef.current) return;
        draw(canvasRef.current.getContext('2d'), gameRef.current, layout, palette(), state !== 'idle', hint);
    }, [layout, state, hud, hint]);

    const start = useCallback(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        gameRef.current = createGame({...layout, words: WORDS});
        setPaused(false);
        playSound('go');
        sync(gameRef.current);
        setState('playing');
    }, [layout, sync]);

    useEffect(() => {
        if (state !== 'playing' || !layout) return undefined;

        const ctx = canvasRef.current.getContext('2d');
        const canvas = canvasRef.current;
        const colors = palette();
        const game = gameRef.current;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1.3 : 1;
        let frame;
        let last = performance.now();
        let sinceStep = -1; // a short pause so the player can get ready

        const finish = () => {
            // A new personal best gets the fanfare; any other run ends on the sad notes.
            playSound(game.score > 0 && game.score > bestRef.current ? 'best' : 'lose');
            if (game.score > bestRef.current) {
                bestRef.current = game.score;
                saveBest(game.score);
            }
            setSummary({score: game.score, best: bestRef.current, reason: game.reason});
            sync(game);
            setState('over');
        };

        // Pause and resume (Space, the button, or switching to another tab).
        let isPaused = false;
        const setPause = (value) => {
            if (value === isPaused) return;
            isPaused = value;
            setPaused(value);
            if (value) {
                cancelAnimationFrame(frame);
                draw(ctx, game, layout, colors, true, hint);
                drawPaused(ctx);
                playSound('pause');
            } else {
                last = performance.now();
                sinceStep = -0.7; // a moment to get ready again
                playSound('resume');
                frame = requestAnimationFrame(loop);
            }
        };
        pauseRef.current = () => setPause(!isPaused);

        const loop = (now) => {
            sinceStep += Math.min((now - last) / 1000, 0.1);
            last = now;
            const interval = Math.max(0.17, 0.3 - game.score * 0.007) * calm;

            while (sinceStep >= interval) {
                sinceStep -= interval;
                const result = tick(game);
                if (result.type === 'over') {
                    draw(ctx, game, layout, colors, true, hint);
                    finish();

                    return;
                }
                if (result.type === 'letter') playSound('hit', {step: game.index - 1});
                if (result.type === 'word') playSound('win');
                if (result.type !== 'move') sync(game);
            }
            draw(ctx, game, layout, colors, true, hint);
            frame = requestAnimationFrame(loop);
        };

        const onKey = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
            if (event.key === ' ' || event.code === 'Space') {
                event.preventDefault();
                if (!event.repeat) setPause(!isPaused);

                return;
            }
            if (isPaused) return;
            const direction = KEYS[event.key] || KEYS[event.key.toLowerCase?.()];
            if (!direction) return;
            event.preventDefault();
            if (turn(game, direction)) playSound('click');
        };

        // Swipe: pick the dominant direction once the finger has moved far enough.
        let origin = null;
        const onHide = () => {
            if (document.hidden) setPause(true);
        };
        const onDown = (event) => {
            origin = {x: event.clientX, y: event.clientY};
        };
        const onMove = (event) => {
            if (!origin || isPaused) return;
            const dx = event.clientX - origin.x;
            const dy = event.clientY - origin.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
            if (turn(game, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))) playSound('click');
            origin = {x: event.clientX, y: event.clientY};
        };
        const onUp = () => {
            origin = null;
        };

        window.addEventListener('keydown', onKey);
        document.addEventListener('visibilitychange', onHide);
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        frame = requestAnimationFrame(loop);

        return () => {
            window.removeEventListener('keydown', onKey);
            document.removeEventListener('visibilitychange', onHide);
            pauseRef.current = null;
            canvas.removeEventListener('pointerdown', onDown);
            canvas.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('pointerup', onUp);
            canvas.removeEventListener('pointercancel', onUp);
            cancelAnimationFrame(frame);
        };
    }, [state, layout, sync, hint]);

    const letters = hud.word.split('');
    const reasons = {wall: 'You hit the wall.', tail: 'You bit your own tail.', wrong: 'Wrong letter.'};

    return (
        <div className="snake" ref={holderRef}>
            {layout && (
                <div className="snake__board" style={{maxWidth: `${layout.cols * layout.cell}px`}}>
                    <div className="snake__hud">
                        <span>Words {hud.score} &nbsp; Best {Math.max(bestRef.current, hud.score)}</span>
                        <span>Length {hud.length}</span>
                        <button type="button" className="snake__sound" aria-pressed={soundOn} onClick={toggleSound}>
                            Sound {soundOn ? 'on' : 'off'}
                        </button>
                    </div>
                    <div
                        className="snake__word"
                        role="img"
                        aria-label={`Spell ${hud.word}. ${hud.index} of ${letters.length} letters eaten.`}
                    >
                        {letters.map((letter, i) => (
                            <span key={`${hud.word}-${i}`} className={i < hud.index ? 'is-eaten' : (i === hud.index ? 'is-next' : '')}>
                                {letter.toUpperCase()}
                            </span>
                        ))}
                    </div>
                    <canvas
                        ref={canvasRef}
                        className="snake__canvas"
                        style={{aspectRatio: `${layout.cols} / ${layout.rows}`}}
                        role="img"
                        aria-label="Spell Snake game. Steer the snake to eat the letters in order and spell the word."
                    />
                    <div className="snake__bar">
                        {state === 'idle' && (
                            <>
                                <p>{touch ? 'Swipe on the board to steer. Eat the green letter first.' : 'Steer with the arrow keys or W A S D. Eat the green letter first.'}</p>
                                <button type="button" className="snake__btn" onClick={start}>Play while you wait</button>
                            </>
                        )}
                        {state === 'playing' && (
                            <>
                                <p>
                                    {paused
                                        ? (touch ? 'Paused. Tap Resume to carry on.' : 'Paused. Press Space or Resume to carry on.')
                                        : (touch ? 'Swipe to steer. Walls wrap around. Avoid red letters and your tail.' : 'Steer with W A S D or the arrow keys. Space pauses. Walls wrap around. Avoid red letters and your tail.')}
                                </p>
                                <button type="button" className="snake__btn" onClick={() => pauseRef.current?.()}>
                                    {paused ? 'Resume' : 'Pause'}
                                </button>
                            </>
                        )}
                        {state === 'over' && (
                            <>
                                <p>
                                    {reasons[summary.reason] || 'Run over.'} You spelled {summary.score}{' '}
                                    {summary.score === 1 ? 'word' : 'words'}. Best: {summary.best}.
                                </p>
                                <button type="button" className="snake__btn" onClick={start}>Play again</button>
                            </>
                        )}
                    </div>
                    {touch && <p className="snake__note">TypeQuest lessons work best on a computer with a keyboard.</p>}
                </div>
            )}
        </div>
    );
}
