import {useCallback, useEffect, useRef, useState} from 'react';

import useGameSubmission from './useGameSubmission';
import useTypingStats from './useTypingStats';

const TICK_MS = 50;

function readBest(id) {
    try {
        return Number(localStorage.getItem(`typequest-best-${id}`)) || 0;
    } catch {
        return 0;
    }
}

function writeBest(id, score) {
    try {
        localStorage.setItem(`typequest-best-${id}`, String(score));
    } catch {
        // Private mode: the best score just is not kept.
    }
}

// Everything the word games have in common: the loop, pause, typing stats,
// best score and saving the result. The rules of each game live in
// utils/games/*.js and are passed in as `rules`:
//
//   rules.create()                 a fresh state object
//   rules.tick(state, dtMs)        advance the game; sets state.finished
//   rules.type(state, value)       returns {word, good} when a word is cleared
export default function useArcadeSession(rules, config) {
    const [status, setStatus] = useState('ready'); // ready | playing | paused | finished
    const [input, setInput] = useState('');
    const [view, setView] = useState(() => structuredClone(rules.create()));
    const [result, setResult] = useState(null);
    const [best, setBest] = useState(() => readBest(config.id));

    const state = useRef(rules.create());

    const {
        reset: resetStats,
        recordInput,
        recordWord,
        snapshot,
        claimSubmission,
        pause: pauseStats,
        resume: resumeStats,
    } = useTypingStats();
    const {submission, submit, retry, reset: resetSubmission} = useGameSubmission();

    const finish = useCallback((reason) => {
        const current = state.current;
        const stats = snapshot();
        const previousBest = readBest(config.id);
        const isBest = current.score > previousBest;

        if (isBest) writeBest(config.id, current.score);

        setBest(Math.max(previousBest, current.score));
        setResult({
            reason,
            score: current.score,
            destroyed: current.destroyed,
            bestCombo: current.bestCombo,
            survived: Math.round(current.elapsed / 1000),
            bombsHit: current.bombsHit ?? 0,
            peak: current.peak ?? 0,
            bossesDown: current.bossesDown ?? 0,
            isBest,
            wpm: stats.wpm,
            accuracy: stats.accuracy,
        });
        setView(structuredClone(current));
        setInput('');
        setStatus('finished');

        if (claimSubmission() && stats.correctCharacters > 0) {
            submit({...stats, gameType: config.gameType, difficulty: config.difficulty});
        }
    }, [config, snapshot, claimSubmission, submit]);

    // The loop only runs while playing, so pausing freezes everything.
    useEffect(() => {
        if (status !== 'playing') return undefined;

        let last = performance.now();

        const timer = setInterval(() => {
            const now = performance.now();
            const dt = Math.min(100, now - last);

            last = now;

            const current = state.current;

            if (current.finished) return;

            rules.tick(current, dt);

            if (current.finished) finish(current.finished);
            else setView(structuredClone(current));
        }, TICK_MS);

        return () => clearInterval(timer);
    }, [status, rules, finish]);

    const start = useCallback(() => {
        resetStats();
        resetSubmission();
        state.current = rules.create();
        setInput('');
        setResult(null);
        setView(structuredClone(state.current));
        setStatus('playing');
    }, [rules, resetStats, resetSubmission]);

    const pause = useCallback(() => {
        if (status !== 'playing') return;

        pauseStats();
        setStatus('paused');
    }, [status, pauseStats]);

    const resume = useCallback(() => {
        if (status !== 'paused') return;

        resumeStats();
        setStatus('playing');
    }, [status, resumeStats]);

    // Pause automatically when the player switches tabs.
    useEffect(() => {
        function handleVisibility() {
            if (document.hidden) pause();
        }

        document.addEventListener('visibilitychange', handleVisibility);

        return () => document.removeEventListener('visibilitychange', handleVisibility);
    }, [pause]);

    const changeInput = useCallback((rawValue) => {
        if (status !== 'playing') return;

        const value = rawValue.toLowerCase().replace(/[^a-z]/g, '');

        recordInput(value);

        const cleared = rules.type(state.current, value);

        if (cleared) {
            if (cleared.good) recordWord(cleared.word.text.length);
            else recordInput('');

            setInput('');
            setView(structuredClone(state.current));

            if (state.current.finished) finish(state.current.finished);
        } else {
            setInput(value);
        }
    }, [status, rules, recordInput, recordWord, finish]);

    return {
        status,
        input,
        view,
        result,
        best,
        submission,
        retry,
        start,
        pause,
        resume,
        changeInput,
        clearInput: () => setInput(''),
    };
}
