import {useLayoutEffect} from 'react';

// The passage sits in a small window of a few lines (see .kc-passage-wrap).
// Each time the caret moves, slide the text so the line being typed stays on
// the second row. The text is moved with a CSS transform (not the browser's
// scrolling), so nothing in the browser can cancel or undo the move.
export default function useCaretInView(position, active = true) {
    useLayoutEffect(() => {
        if (!active) return;

        const caret = document.querySelector('.kc-ch.is-current');
        const wrap = caret?.closest('.kc-passage-wrap');
        const passage = wrap?.querySelector('.kc-passage');
        if (!caret || !wrap || !passage) return;

        // Some browsers scroll a hidden-overflow box to reveal a focused input.
        if (wrap.scrollTop !== 0) wrap.scrollTop = 0;

        const measured = parseFloat(getComputedStyle(passage).lineHeight);
        const lineHeight = Number.isFinite(measured) ? measured : caret.offsetHeight * 1.8;
        const maxShift = Math.max(0, passage.offsetHeight - wrap.clientHeight);
        const shift = Math.min(maxShift, Math.max(0, caret.offsetTop - lineHeight));

        passage.style.transform = `translateY(${-shift}px)`;
    }, [position, active]);
}
