import useSlowHint from '../hooks/useSlowHint.js';
import TypingRunner from './TypingRunner.jsx';

// Shown while the session is restored. The free API host sleeps when idle,
// so after a few seconds we explain the wait and offer a small game.
// `ready` means the server answered; if the player started the game we let
// them finish and continue when they choose.
export default function AuthLoading({ready = false, onContinue, onEngaged}) {
    const slow = useSlowHint(!ready, 4000);

    return (
        <div className="auth-loading" role="status" aria-live="polite">
            {ready ? (
                <>
                    <h2>The server is ready</h2>
                    <p>Finish your run, then continue.</p>
                    <button type="button" className="runner__btn runner__btn--go" onClick={onContinue}>
                        Continue to TypeQuest
                    </button>
                </>
            ) : (
                <>
                    <h2>Loading TypeQuest...</h2>
                    <p>
                        {slow
                            ? 'Waking up the server. The free host sleeps when idle, so the first load can take up to a minute.'
                            : 'Preparing your typing adventure.'}
                    </p>
                </>
            )}
            {(slow || ready) && <TypingRunner onActiveChange={(active) => active && onEngaged?.()}/>}
        </div>
    );
}
