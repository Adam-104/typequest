const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

// The server sends times such as "2026-12-17T04:07:32" without a zone, and
// they are always UTC. Without a marker the browser would read them as local
// time and show the wrong hour. Adding "Z" makes `new Date(...)` convert them
// to the player's own time zone everywhere (history, charts, streaks).
const ZONELESS_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/;

function reviveServerTime(_key, value) {
  return typeof value === 'string' && ZONELESS_TIME.test(value) ? `${value}Z` : value;
}

export async function apiRequest(
  endpoint,
  { method = 'GET', body, token, headers = {} } = {},
) {
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Could not reach the server. If it was idle it may still be waking up, so wait a minute and try again.',
    );
  }

  const responseText = await response.text();

  let data = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText, reviveServerTime);
    } catch {
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`,
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}