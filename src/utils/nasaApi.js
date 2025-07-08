const CACHE_TIME = 10 * 60 * 1000;
const cache = new Map();

// Repeated visits and simultaneous requests share one response.
export const fetchNasa = (resource, params = {}) => {
  const url = `/api/nasa?${new URLSearchParams({ resource, ...params })}`;
  const entry = cache.get(url);
  if (entry && Date.now() - entry.time < CACHE_TIME) return entry.request;

  const request = fetch(url).then(async (response) => {
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      throw new Error(data?.error || "NASA data is currently unavailable. Please try again later.");
    }
    return data;
  });

  cache.set(url, { request, time: Date.now() });
  request.catch(() => cache.delete(url));
  return request;
};
