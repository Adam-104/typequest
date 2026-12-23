import {useSyncExternalStore} from 'react';

const QUERY = '(max-width: 700px)';

function subscribe(callback) {
    const query = window.matchMedia(QUERY);

    query.addEventListener('change', callback);

    return () => query.removeEventListener('change', callback);
}

// True on phone-sized screens; updates when the window is resized or rotated.
export default function useSmallScreen() {
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(QUERY).matches,
        () => false,
    );
}
