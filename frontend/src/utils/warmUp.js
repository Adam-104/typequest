// The free API host sleeps when idle. Knocking on it as soon as the site opens
// starts it waking up while the visitor is still reading the page.
// Fire and forget: the answer is not used, so a no-cors request is enough.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export function warmUpServer() {
    try {
        fetch(`${API_BASE_URL}/actuator/health`, {mode: 'no-cors', cache: 'no-store'}).catch(() => {});
    } catch {
        // Nothing to do: this is only a courtesy request.
    }
}
