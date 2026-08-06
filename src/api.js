const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1/nure-api/index.php';

export async function apiRequest(resource, options = {}) {
  const { id, query, ...fetchOptions } = options;
  const url = new URL(API_URL);
  url.searchParams.set('resource', resource);
  if (id) url.searchParams.set('id', id);
  Object.entries(query || {}).forEach(([key, value]) => url.searchParams.set(key, value));

  const response = await fetch(url, {
    ...fetchOptions,
    credentials: 'include',
    headers: {
      ...(fetchOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...fetchOptions.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || 'Something went wrong.');
    error.status = response.status;
    throw error;
  }
  return payload;
}

export const uploadImage = (file) => {
  const body = new FormData();
  body.append('image', file);
  return apiRequest('upload', { method: 'POST', body });
};

export const getStorefrontData = () => Promise.all([
  apiRequest('categories'),
  apiRequest('products', { query: { storefront: 1 } }),
]);

export { API_URL };
