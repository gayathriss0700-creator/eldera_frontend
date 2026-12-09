const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const API_BASE_URL = configuredApiUrl || (import.meta.env.DEV
  ? `http://${window.location.hostname || 'localhost'}:5000/api`
  : '');

export async function apiRequest(path, { method = 'GET', body } = {}) {
  if (!API_BASE_URL) {
    throw new Error('The production API URL is not configured. Set VITE_API_URL to your deployed backend URL ending in /api, then redeploy the frontend.');
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error(`Cannot reach the Eldera API at ${API_BASE_URL}. Verify the backend is deployed, its health endpoint is available, and its CORS allow-list includes this frontend origin.`);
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
