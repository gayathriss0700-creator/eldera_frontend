const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const API_BASE_URL = configuredApiUrl
  ? (import.meta.env.DEV && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configuredApiUrl)
    ? `http://${window.location.hostname || 'localhost'}:5000/api`
    : (configuredApiUrl.endsWith('/api') ? configuredApiUrl : `${configuredApiUrl}/api`))
  : (import.meta.env.DEV
    ? `http://${window.location.hostname || 'localhost'}:5000/api`
    : 'https://eldera-backend.onrender.com/api');

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        credentials: 'include',
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(60000)
      });
      break;
    } catch {
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 4000));
    }
  }
  if (!response) {
    throw new Error(`Cannot reach the Eldera API at ${API_BASE_URL}. The Render backend may be starting. Wait a moment and try again.`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('The Eldera API returned an invalid response.');
  }
  if (!response.ok) {
    const error = new Error(data.error || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return data;
}
