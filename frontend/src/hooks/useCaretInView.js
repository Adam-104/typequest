import {useEffect, useRef} from 'react';

// The passage sits in a small window of a few lines (see .kc-passage-wrap).
// Whenever the caret moves to a new line, glide the text up by exactly one
// line so the line being typed stays in the same spot. The keyboard and the
// stats never move, and nobody has to scroll.
export default function useCaretInView(position, active = true) {
    const lastLine = useRef(-1);

    useEffect(() => {
        if (!active) {
            lastLine.current = -1;
            return;
        }

        const caret = document.querySelector('.kc-ch.is-current');
        const wrap = caret?.closest('.kc-passage-wrap');
        if (!caret || !wrap) return;

        const line = caret.offsetTop;
        if (line === lastLine.current) return;
        lastLine.current = line;

        const lineHeight = caret.offsetHeight ? parseFloat(getComputedStyle(caret.parentElement).lineHeight) : 0;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Keep one finished line above the caret as context.
        wrap.scrollTo({
            top: Math.max(0, line - (lineHeight || 0)),
            behavior: reduced ? 'auto' : 'smooth',
        });
    }, [position, active]);
}
