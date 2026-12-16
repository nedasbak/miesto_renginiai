export async function apiRequest(path, options) {
  const response = await fetch('/api' + path, options);
  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Nepavyko atlikti užklausos.');

  return data;
}

export function apiJson(path, method, data) {
  return apiRequest(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}
