import {useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';

import '../styles/dialog.css';

// Shown when you open a lesson you stopped halfway. Esc or a click outside
// closes it and keeps the saved run, so nothing is lost by looking away.
export default function ResumeDialog({title, percent, savedAgo, onContinue, onFresh, onClose}) {
    const titleId = useId();
    const bodyId = useId();
    const continueRef = useRef(null);

    useEffect(() => {
        const previous = document.activeElement;

        continueRef.current?.focus();

        function onKey(event) {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
            }

            if (event.key === 'Tab') {
                const buttons = [...document.querySelectorAll('.dialog-card button:not(:disabled)')];

                if (!buttons.length) return;

                const first = buttons[0];
                const last = buttons[buttons.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        // Capture phase, so Enter and Esc here do not also reach the lesson page.
        window.addEventListener('keydown', onKey, true);

        return () => {
            window.removeEventListener('keydown', onKey, true);
            previous?.focus?.();
        };
    }, [onClose]);

    return createPortal(
        <div
            className="dialog-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                className="dialog-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={bodyId}
            >
                <div className="dialog-stamp" aria-hidden="true">↺</div>
                <h2 id={titleId}>Pick up where you left off?</h2>
                <p id={bodyId}>
                    You were {percent}% through <strong>{title}</strong>
                    {savedAgo ? ` (${savedAgo})` : ''}. Carry on from there, or start the lesson again from the beginning.
                </p>

                <div className="dialog-actions">
                    <button type="button" className="dialog-btn" onClick={onFresh}>Start fresh</button>
                    <button ref={continueRef} type="button" className="dialog-btn dialog-btn--primary" onClick={onContinue}>
                        Continue
                    </button>
                </div>
            </section>
        </div>,
        document.body,
    );
}
