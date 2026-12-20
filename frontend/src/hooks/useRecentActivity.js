import {useMemo} from 'react';

import {useLessonProgress} from '../context/LessonProgressContext';
import {usePlayer} from '../context/PlayerContext';
import {getLesson} from '../data/curriculum';
import {starsForProgress} from '../utils/lessonGrade';
import {GAME_LABELS} from '../utils/progression';
import {GAME_ROUTES} from '../utils/recentActivity';

// The player's latest lessons and games, newest first. Each lesson and each
// game appears once (its most recent play), so the list stays varied.
export default function useRecentActivity(limit = 5) {
    const {progress} = useLessonProgress();
    const {history} = usePlayer();

    return useMemo(() => {
        const rows = [];

        Object.entries(progress).forEach(([id, entry]) => {
            const lesson = getLesson(id);
            const at = new Date(entry.updatedAt || entry.completedAt || '').getTime();

            if (!lesson || !Number.isFinite(at)) return;

            const stars = starsForProgress(entry);

            rows.push({
                key: `lesson-${id}`,
                kind: 'lesson',
                lessonId: id,
                at,
                title: `Lesson ${lesson.id} · ${lesson.title}`,
                sub: entry.completed
                    ? `Passed · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`
                    : `Not passed yet · ${Math.round(entry.accuracy)}% accuracy`,
                score: entry.bestWpm ? `${Math.round(entry.bestWpm)} WPM` : '',
                to: `/learn/lesson/${id}`,
            });
        });

        const seen = new Set();

        [...history]
            .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt))
            .forEach((game) => {
                if (seen.has(game.gameType)) return;

                seen.add(game.gameType);

                const at = new Date(game.playedAt).getTime();

                if (!Number.isFinite(at)) return;

                rows.push({
                    key: `game-${game.gameType}`,
                    kind: 'game',
                    at,
                    title: GAME_LABELS[game.gameType] ?? game.gameType,
                    sub: `Game · ${Math.round(game.accuracy)}% accuracy`,
                    score: `${Math.round(game.wpm)} WPM`,
                    to: GAME_ROUTES[game.gameType] ?? '/games',
                });
            });

        return rows.sort((a, b) => b.at - a.at).slice(0, limit);
    }, [progress, history, limit]);
}
