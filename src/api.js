const API_HOST = window.location.hostname || 'localhost';
const API_BASE_URL = import.meta.env.VITE_API_URL || `http://${API_HOST}:5000/api`;

export async function apiRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('Cannot reach the Eldera API. Start the backend and check its MongoDB connection.');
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
