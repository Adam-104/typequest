import {useCallback, useEffect, useRef, useState} from 'react';
import {commonWords} from '../data/words.js';

// A tiny offline game for the "server is waking up" wait. It never calls the
// API, so it works while the server is still asleep.
//   Computers: words run at the keycap, type the nearest word to jump over it.
//   Phones and tablets: no keyboard to type on, so tap anywhere to jump.

const BEST_KEY = 'typequest_runner_best';
const WORDS = commonWords.filter((word) => /^[a-z]{3,7}$/.test(word));

const MODES = {
    type: {w: 720, h: 230, ground: 176, playerX: 96, player: 34, block: 38, blockW: 30, peak: 78, jumpTime: 0.62, font: 20},
    tap: {w: 360, h: 230, ground: 176, playerX: 52, player: 34, block: 34, blockW: 28, peak: 92, jumpTime: 0.75, font: 15},
};

function isTouchDevice() {
    return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
}

function readBest(mode) {
    try {
        return Number(localStorage.getItem(`${BEST_KEY}_${mode}`)) || 0;
    } catch {
        return 0;
    }
}

function saveBest(mode, value) {
    try {
        localStorage.setItem(`${BEST_KEY}_${mode}`, String(value));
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

function liftOf(game, m) {
    const t = Math.min(game.jump / m.jumpTime, 1);

    return game.jump > 0 ? Math.sin(t * Math.PI) * m.peak : 0;
}

function draw(ctx, game, colors, best, m, tap) {
    ctx.clearRect(0, 0, m.w, m.h);

    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, m.ground + 1);
    ctx.lineTo(m.w, m.ground + 1);
    ctx.stroke();

    // In typing mode the word being typed is the nearest one not yet cleared.
    const target = game.obstacles.find((item) => !item.cleared);

    ctx.font = `700 ${m.font}px "Courier Prime", "Courier New", monospace`;
    ctx.textBaseline = 'alphabetic';
    for (const item of game.obstacles) {
        ctx.globalAlpha = item.cleared ? 0.25 : 1;
        ctx.fillStyle = colors.ribbon;
        roundRect(ctx, item.x, m.ground - m.block, m.blockW, m.block, 4);
        ctx.fill();

        if (!tap) {
            const typed = item.word.slice(0, item.typed);
            const rest = item.word.slice(item.typed);
            const typedWidth = ctx.measureText(typed).width;
            const left = item.x + m.blockW / 2 - ctx.measureText(item.word).width / 2;

            ctx.fillStyle = colors.ink;
            ctx.fillText(typed, left, m.ground - m.block - 12);
            ctx.fillStyle = item === target ? colors.ink : colors.muted;
            ctx.fillText(rest, left + typedWidth, m.ground - m.block - 12);
            if (item === target) {
                ctx.fillRect(left + typedWidth, m.ground - m.block - 7, ctx.measureText(rest[0] || ' ').width, 3);
            }
        }
        ctx.globalAlpha = 1;
    }

    // The player is a keycap that hops over the blocks.
    const y = m.ground - m.player - liftOf(game, m);
    ctx.fillStyle = colors.key;
    roundRect(ctx, m.playerX, y, m.player, m.player, 7);
    ctx.fill();
    ctx.fillStyle = colors.sheet;
    ctx.font = '700 18px "Courier Prime", "Courier New", monospace';
    ctx.fillText('T', m.playerX + 11, y + 24);

    ctx.fillStyle = colors.muted;
    ctx.font = `700 ${tap ? 13 : 15}px "Courier Prime", "Courier New", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(`${tap ? 'Jumps' : 'Words'} ${game.score}   Best ${Math.max(best, game.score)}`, m.w - 12, 24);
    ctx.textAlign = 'left';

    if (game.flash > 0) {
        ctx.strokeStyle = colors.ribbon;
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, m.w - 3, m.h - 3);
    }
}

export default function TypingRunner({onActiveChange}) {
    const [tap] = useState(isTouchDevice);
    const modeName = tap ? 'tap' : 'type';
    const m = MODES[modeName];
    const canvasRef = useRef(null);
    const gameRef = useRef(newGame());
    const bestRef = useRef(readBest(modeName));
    const jumpRef = useRef(() => {});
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
        canvas.width = m.w * ratio;
        canvas.height = m.h * ratio;
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    }, [m]);

    // Always draw the still frame, so the idle and game-over screens look right.
    useEffect(() => {
        if (state === 'playing') return;
        draw(canvasRef.current.getContext('2d'), gameRef.current, palette(), bestRef.current, m, tap);
    }, [state, m, tap]);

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
                saveBest(modeName, game.score);
            }
            setSummary({score: game.score, best: bestRef.current});
            setState('over');
        };

        // Tap mode: any tap on the game (or Space / Arrow Up) makes the keycap hop.
        jumpRef.current = () => {
            const game = gameRef.current;
            if (game.jump === 0) game.jump = 0.001;
        };

        const onKey = (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return;

            if (tap) {
                if (event.key === ' ' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    jumpRef.current();
                }

                return;
            }

            if (event.key.length !== 1) return;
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
            const speed = (tap ? Math.min(260, 140 + game.score * 6) : Math.min(300, 120 + game.score * 7)) * slow;

            game.sinceSpawn += dt;
            if (game.sinceSpawn >= game.nextGap) {
                game.sinceSpawn = 0;
                game.nextGap = (tap ? 1.5 : 1.9) + Math.random() * 1.1 - Math.min(0.6, game.score * 0.03);
                game.obstacles.push({x: m.w + 10, word: tap ? '' : pickWord(game.score), typed: 0, cleared: false});
            }

            for (const item of game.obstacles) item.x -= speed * dt;
            game.obstacles = game.obstacles.filter((item) => item.x > -120);
            if (game.jump > 0) game.jump = game.jump + dt > m.jumpTime ? 0 : game.jump + dt;
            if (game.flash > 0) game.flash -= dt;

            if (tap) {
                // A block counts as cleared once it slips past the keycap.
                for (const item of game.obstacles) {
                    if (!item.cleared && item.x + m.blockW < m.playerX) {
                        item.cleared = true;
                        game.score += 1;
                    }
                }
            }

            draw(ctx, game, colors, bestRef.current, m, tap);

            const overlaps = (item) => item.x < m.playerX + m.player - 4 && item.x + m.blockW > m.playerX + 4;
            const hit = tap
                ? game.obstacles.some((item) => !item.cleared && overlaps(item) && liftOf(game, m) < m.block - 4)
                : game.obstacles.some((item) => !item.cleared && item.x < m.playerX + m.player - 4);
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
    }, [state, m, tap, modeName]);

    const unit = tap ? 'jump' : 'word';

    return (
        <div className="runner" style={{maxWidth: `${m.w}px`}}>
            <canvas
                ref={canvasRef}
                className="runner__canvas"
                style={{aspectRatio: `${m.w} / ${m.h}`}}
                role="img"
                aria-label={tap
                    ? 'Jumping game. Tap the game to hop over the blocks.'
                    : 'Typing runner game. Type the word on the nearest block to jump over it.'}
                onPointerDown={() => state === 'playing' && tap && jumpRef.current()}
            />
            <div className="runner__bar">
                {state === 'idle' && (
                    <>
                        <p>{tap ? 'Tap the game to hop over each block.' : 'Type the word on each block to jump over it.'}</p>
                        <button type="button" className="runner__btn" onClick={start}>Play while you wait</button>
                    </>
                )}
                {state === 'playing' && <p>{tap ? 'Tap the game to jump.' : 'Keep typing. Words only, no Enter needed.'}</p>}
                {state === 'over' && (
                    <>
                        <p>
                            You made {summary.score} {unit}{summary.score === 1 ? '' : 's'}. Best: {summary.best}.
                        </p>
                        <button type="button" className="runner__btn" onClick={start}>Play again</button>
                    </>
                )}
            </div>
            {tap && <p className="runner__note">TypeQuest lessons work best on a computer with a keyboard.</p>}
        </div>
    );
}
