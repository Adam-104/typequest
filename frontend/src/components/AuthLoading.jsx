import useSlowHint from '../hooks/useSlowHint.js';

// Shown while the session is restored. The free API host sleeps when idle,
// so after a few seconds we explain the wait instead of looking frozen.
export default function AuthLoading() {
    const slow = useSlowHint(true, 4000);

    return (
        <div className="auth-loading" role="status" aria-live="polite">
            <h2>Loading TypeQuest...</h2>
            <p>
                {slow
                    ? 'Waking up the server. The free host sleeps when idle, so the first load can take up to a minute.'
                    : 'Preparing your typing adventure.'}
            </p>
        </div>
    );
}
