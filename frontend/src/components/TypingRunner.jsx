import {useCallback, useEffect, useRef, useState} from 'react';
import {commonWords} from '../data/words.js';

// A tiny offline game for the "server is waking up" wait. Words run at the
// keycap: type the nearest word to jump over it. It never calls the API, so it
// works while the server is still asleep.

const WIDTH = 720;
const HEIGHT = 230;
const GROUND = 176;
const PLAYER_X = 96;
const PLAYER_SIZE = 34;
const BEST_KEY = 'typequest_runner_best';

const WORDS = commonWords.filter((word) => /^[a-z]{3,7}$/.test(word));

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

function pickWord(score) {
    const maxLength = Math.min(7, 4 + Math.floor(score / 5));
    const pool = WORDS.filter((word) => word.length <= maxLength);

    return pool[Math.floor(Math.random() * pool.length)];
}

function newGame() {
    return {
        obstacles: [],
        score: 0,
        sinceSpawn: 0,
        nextGap: 1.4,
        jump: 0, // 0 = on the ground, otherwise seconds into the jump
        flash: 0,
        over: false,
    };
}

function palette() {
    const css = getComputedStyle(document.documentElement);
    const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;

    return {
        ink: read('--ink', '#201b15'),
        muted: read('--muted', '#695f50'),
        ribbon: read('--ribbon', '#b3321f'),
        sheet: read('--sheet', '#fbf7ea'),
        key: '#264a76',
    };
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

function draw(ctx, game, colors, best) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 1);
    ctx.lineTo(WIDTH, GROUND + 1);
    ctx.stroke();

    // The word being typed is the nearest one that has not been cleared.
    const target = game.obstacles.find((item) => !item.cleared);

    ctx.font = '700 20px "Courier Prime", "Courier New", monospace';
    ctx.textBaseline = 'alphabetic';
    for (const item of game.obstacles) {
        const blockHeight = 38;
        ctx.globalAlpha = item.cleared ? 0.25 : 1;
        ctx.fillStyle = colors.ribbon;
        roundRect(ctx, item.x, GROUND - blockHeight, 30, blockHeight, 4);
        ctx.fill();

        const typed = item.word.slice(0, item.typed);
        const rest = item.word.slice(item.typed);
        const typedWidth = ctx.measureText(typed).width;
        const left = item.x + 15 - ctx.measureText(item.word).width / 2;

        ctx.fillStyle = colors.ink;
        ctx.fillText(typed, left, GROUND - blockHeight - 12);
        ctx.fillStyle = item === target ? colors.ink : colors.muted;
        ctx.fillText(rest, left + typedWidth, GROUND - blockHeight - 12);
        if (item === target) {
            ctx.fillRect(left + typedWidth, GROUND - blockHeight - 7, ctx.measureText(rest[0] || ' ').width, 3);
        }
        ctx.globalAlpha = 1;
    }

    // The player is a keycap that hops over the words.
    const t = Math.min(game.jump / 0.62, 1);
    const lift = game.jump > 0 ? Math.sin(t * Math.PI) * 78 : 0;
    const y = GROUND - PLAYER_SIZE - lift;
    ctx.fillStyle = colors.key;
    roundRect(ctx, PLAYER_X, y, PLAYER_SIZE, PLAYER_SIZE, 7);
    ctx.fill();
    ctx.fillStyle = colors.sheet;
    ctx.font = '700 18px "Courier Prime", "Courier New", monospace';
    ctx.fillText('T', PLAYER_X + 11, y + 24);

    ctx.fillStyle = colors.muted;
    ctx.font = '700 15px "Courier Prime", "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Words ${game.score}   Best ${Math.max(best, game.score)}`, WIDTH - 14, 26);
    ctx.textAlign = 'left';

    if (game.flash > 0) {
        ctx.strokeStyle = colors.ribbon;
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, WIDTH - 3, HEIGHT - 3);
    }
}

export default function TypingRunner({onActiveChange}) {
    const canvasRef = useRef(null);
    const gameRef = useRef(newGame());
    const bestRef = useRef(readBest());
    const [state, setState] = useState('idle'); // idle | playing | over
    const [summary, setSummary] = useState({score: 0, best: bestRef.current});

    useEffect(() => {
        onActiveChange?.(state === 'playing');
    }, [state, onActiveChange]);

    const start = useCallback(() => {
        gameRef.current = newGame();
        setState('playing');
    }, []);

    // Size the canvas for sharp text on high-density screens.
    useEffect(() => {
        const canvas = canvasRef.current;
        const ratio = window.devicePixelRatio || 1;
        canvas.width = WIDTH * ratio;
        canvas.height = HEIGHT * ratio;
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    }, []);

    // Always draw the still frame, so the idle and game-over screens look right.
    useEffect(() => {
        if (state === 'playing') return;
        draw(canvasRef.current.getContext('2d'), gameRef.current, palette(), bestRef.current);
    }, [state]);

    useEffect(() => {
        if (state !== 'playing') return undefined;

        const ctx = canvasRef.current.getContext('2d');
        const colors = palette();
        const slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.75 : 1;
        let frame;
        let last = performance.now();

        const finish = () => {
            const game = gameRef.current;
            game.over = true;
            if (game.score > bestRef.current) {
                bestRef.current = game.score;
                saveBest(game.score);
            }
            setSummary({score: game.score, best: bestRef.current});
            setState('over');
        };

        const onKey = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
            const game = gameRef.current;
            const target = game.obstacles.find((item) => !item.cleared);
            if (!target) return;
            event.preventDefault();

            if (event.key.toLowerCase() === target.word[target.typed]) {
                target.typed += 1;
                if (target.typed === target.word.length) {
                    target.cleared = true;
                    game.score += 1;
                    game.jump = 0.001;
                }
            } else {
                game.flash = 0.15;
            }
        };

        const tick = (now) => {
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;
            const game = gameRef.current;
            const speed = Math.min(300, 120 + game.score * 7) * slow;

            game.sinceSpawn += dt;
            if (game.sinceSpawn >= game.nextGap) {
                game.sinceSpawn = 0;
                game.nextGap = 1.9 + Math.random() * 1.1 - Math.min(0.6, game.score * 0.03);
                game.obstacles.push({x: WIDTH + 10, word: pickWord(game.score), typed: 0, cleared: false});
            }

            for (const item of game.obstacles) item.x -= speed * dt;
            game.obstacles = game.obstacles.filter((item) => item.x > -120);
            if (game.jump > 0) game.jump = game.jump + dt > 0.62 ? 0 : game.jump + dt;
            if (game.flash > 0) game.flash -= dt;

            draw(ctx, game, colors, bestRef.current);

            const hit = game.obstacles.some((item) => !item.cleared && item.x < PLAYER_X + PLAYER_SIZE - 4);
            if (hit) {
                finish();

                return;
            }
            frame = requestAnimationFrame(tick);
        };

        window.addEventListener('keydown', onKey);
        frame = requestAnimationFrame(tick);

        return () => {
            window.removeEventListener('keydown', onKey);
            cancelAnimationFrame(frame);
        };
    }, [state]);

    return (
        <div className="runner">
            <canvas
                ref={canvasRef}
                className="runner__canvas"
                style={{aspectRatio: `${WIDTH} / ${HEIGHT}`}}
                role="img"
                aria-label="Typing runner game. Type the word on the nearest block to jump over it."
            />
            <div className="runner__bar">
                {state === 'idle' && (
                    <>
                        <p>Type the word on each block to jump over it.</p>
                        <button type="button" className="runner__btn" onClick={start}>Play while you wait</button>
                    </>
                )}
                {state === 'playing' && <p>Keep typing. Words only, no Enter needed.</p>}
                {state === 'over' && (
                    <>
                        <p>
                            You cleared {summary.score} {summary.score === 1 ? 'word' : 'words'}. Best: {summary.best}.
                        </p>
                        <button type="button" className="runner__btn" onClick={start}>Play again</button>
                    </>
                )}
            </div>
        </div>
    );
}
