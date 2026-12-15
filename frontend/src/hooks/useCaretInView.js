import {useEffect} from 'react';

// Keeps the character being typed inside a comfortable band of the screen.
// When it drifts into the bottom (or top) of the window, scroll so the current
// line sits about 40% from the top. That only happens once per line, so typing
// is never interrupted and nobody has to reach for the mouse mid-lesson.
export default function useCaretInView(position, active = true) {
    useEffect(() => {
        if (!active) return;

        const caret = document.querySelector('.kc-ch.is-current');
        if (!caret) return;

        const rect = caret.getBoundingClientRect();
        const height = window.innerHeight;
        const lowest = height * 0.7;
        const highest = height * 0.15;

        if (rect.bottom > lowest || rect.top < highest) {
            window.scrollBy({top: rect.top - height * 0.4, behavior: 'auto'});
        }
    }, [position, active]);
}
