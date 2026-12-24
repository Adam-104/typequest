// Free hosts put the API to sleep when nobody is using it, and waking it takes
// up to a minute. Asking it for its health page as soon as the site opens lets
// it wake while the visitor is still reading the page.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export function wakeServer() {
    try {
        // no-cors: we do not need the answer, only to knock on the door.
        fetch(`${API_BASE_URL}/actuator/health`, {mode: 'no-cors', cache: 'no-store'}).catch(() => {});
    } catch {
        // Nothing to do if the browser refuses.
    }
}

const LAST_OK_KEY = 'typequest_api_last_ok';
const AWAKE_FOR_MS = 8 * 60 * 1000; // Render sleeps after about 15 idle minutes; stay well inside that.

function recentlyAwake() {
    try {
        return Date.now() - Number(localStorage.getItem(LAST_OK_KEY) || 0) < AWAKE_FOR_MS;
    } catch {
        return false;
    }
}

function rememberAwake() {
    try {
        localStorage.setItem(LAST_OK_KEY, String(Date.now()));
    } catch {
        // Storage blocked: we simply probe again next time.
    }
}

// Waits until the API (and its database) really answer, so the sign-in refresh is
// sent to a server that is awake. The refresh token is single use: if that request
// were sent to a sleeping server and the page reloaded meanwhile, the server would
// still spend the token but the browser would never receive the new one.
// Uses a public GET with CORS, so a sleeping host's proxy error page counts as "not yet".
export async function waitForServer({maxMs = 150000, isCancelled = () => false} = {}) {
    if (recentlyAwake()) return true;

    const started = Date.now();

    while (Date.now() - started < maxMs && !isCancelled()) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 40000);

        try {
            const response = await fetch(`${API_BASE_URL}/api/lessons`, {cache: 'no-store', signal: controller.signal});

            if (response.status < 500) {
                rememberAwake();
                return true;
            }
        } catch {
            // Not reachable yet.
        } finally {
            clearTimeout(timer);
        }

        await new Promise((resolve) => setTimeout(resolve, 3000));
    }

    return false;
}
