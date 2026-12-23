import {useCallback, useEffect, useRef, useState} from 'react';

import {buildPayload, createTally, accuracyOf, hit as tallyHit, miss as tallyMiss} from '../utils/phone/tally';
import useGameSubmission from './useGameSubmission';
import useSound from './useSound';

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

const snapshot = (tally, timeLeft) => ({...tally, timeLeft});

// What the phone games have in common: score keeping, an optional countdown,
// pause, best score, sounds and saving the result.
//
//   config  {id, gameType, difficulty, duration?}  duration in seconds
export default function usePhoneSession(config) {
    const [status, setStatus] = useState('ready'); // ready | playing | paused | finished
    const [view, setView] = useState(() => snapshot(createTally(), config.duration ?? null));
    const [result, setResult] = useState(null);
    const [best, setBest] = useState(() => readBest(config.id));

    const tally = useRef(createTally());
    const clock = useRef({startedAt: 0, pausedAt: null, pausedMs: 0});
    const finishedRef = useRef(false);

    const {play} = useSound();
    const {submission, submit, retry, reset: resetSubmission} = useGameSubmission();

    const elapsedSeconds = useCallback(() => {
        const {startedAt, pausedAt, pausedMs} = clock.current;

        return ((pausedAt ?? Date.now()) - startedAt - pausedMs) / 1000;
    }, []);

    const finish = useCallback((reason) => {
        if (finishedRef.current) return;

        finishedRef.current = true;

        const current = tally.current;
        const seconds = Math.max(1, Math.round(elapsedSeconds()));
        const payload = buildPayload(current, seconds, config.gameType, config.difficulty);
        const previousBest = readBest(config.id);
        const isBest = current.score > previousBest;

        if (isBest) writeBest(config.id, current.score);

        setBest(Math.max(previousBest, current.score));
        setResult({
            reason,
            score: current.score,
            correct: current.correct,
            wrong: current.wrong,
            bestStreak: current.bestStreak,
            wpm: payload.wpm,
            accuracy: payload.accuracy,
            seconds,
            isBest,
        });
        setView(snapshot(current, config.duration ? 0 : null));
        setStatus('finished');
        play(isBest ? 'best' : 'win');

        if (current.correct > 0) submit(payload);
    }, [config, elapsedSeconds, play, submit]);

    const start = useCallback(() => {
        tally.current = createTally();
        clock.current = {startedAt: Date.now(), pausedAt: null, pausedMs: 0};
        finishedRef.current = false;
        resetSubmission();
        setResult(null);
        setView(snapshot(tally.current, config.duration ?? null));
        setStatus('playing');
        play('go');
    }, [config.duration, play, resetSubmission]);

    const pause = useCallback(() => {
        if (status !== 'playing') return;

        clock.current.pausedAt = Date.now();
        setStatus('paused');
        play('pause');
    }, [status, play]);

    const resume = useCallback(() => {
        if (status !== 'paused') return;

        clock.current.pausedMs += Date.now() - clock.current.pausedAt;
        clock.current.pausedAt = null;
        setStatus('playing');
        play('resume');
    }, [status, play]);

    useEffect(() => {
        function handleVisibility() {
            if (document.hidden) pause();
        }

        document.addEventListener('visibilitychange', handleVisibility);

        return () => document.removeEventListener('visibilitychange', handleVisibility);
    }, [pause]);

    // The countdown, for games that have one.
    useEffect(() => {
        if (status !== 'playing' || !config.duration) return undefined;

        const timer = setInterval(() => {
            const left = Math.max(0, config.duration - elapsedSeconds());

            setView((current) => ({...current, timeLeft: left}));

            if (left <= 0) finish('time');
        }, 200);

        return () => clearInterval(timer);
    }, [status, config.duration, elapsedSeconds, finish]);

    const hit = useCallback((base = 10) => {
        if (status !== 'playing') return;

        tallyHit(tally.current, base);
        play('hit', {step: Math.min(7, tally.current.streak - 1)});
        setView((current) => snapshot(tally.current, current.timeLeft));
    }, [status, play]);

    const miss = useCallback(() => {
        if (status !== 'playing') return;

        tallyMiss(tally.current);
        play('error');
        setView((current) => snapshot(tally.current, current.timeLeft));
    }, [status, play]);

    return {
        status, view, result, best, submission, retry,
        start, pause, resume, finish, hit, miss,
        accuracy: accuracyOf(view),
    };
}
