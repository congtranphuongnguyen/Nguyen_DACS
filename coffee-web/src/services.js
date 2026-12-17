const getApiBaseUrl = () => {
  // If running on a Vercel deployment, route API requests through Vercel's HTTPS rewrites/proxy
  // to prevent Mixed Content (HTTP on HTTPS) and ERR_CONNECTION_RESET (no HTTPS/SSL support on site4future)
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('vercel.app')) {
    console.warn('[API] Vercel deployment detected. Routing requests via HTTPS relative proxy to prevent Mixed Content/Connection Reset.');
    return '/api-proxy';
  }

  const url = import.meta.env.VITE_API_URL;
  if (!url) {
    console.warn("VITE_API_URL is undefined. Defaulting to http://localhost:5194");
    return "http://localhost:5194";
  }

  let cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;

  if (typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      cleanUrl.startsWith('http:')) {
    cleanUrl = cleanUrl.replace('http:', 'https:');
    console.warn('[API] Auto-upgraded to HTTPS:', cleanUrl);
  }

  return cleanUrl;
};

const API_BASE_URL = getApiBaseUrl();

const apiFetch = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    let message = errorText;
    try {
      const parsed = JSON.parse(errorText);
      if (parsed?.message) {
        message = parsed.message;
      } else if (parsed?.errors) {
        const firstErrors = Object.values(parsed.errors).flat();
        if (firstErrors.length > 0) message = firstErrors[0];
      } else if (parsed?.title) {
        message = parsed.title;
      }
    } catch {
      // keep raw errorText if not JSON
    }
    const err = new Error(message || `Lỗi server: ${response.status} ${response.statusText}`);
    err.status = response.status;
    throw err;
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

export const api = {
  register: async ({ fullName, email, password }) => apiFetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  }),
  login: async ({ email, password }) => apiFetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  }),
  logout: async () => apiFetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
  }),
  changePassword: async ({ currentPassword, newPassword, confirmNewPassword }) => apiFetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword }),
  }),
  getMe: async () => apiFetch(`${API_BASE_URL}/api/auth/me`),
  getProducts: async (category, includeHidden = false) => {
    let url;
    if (API_BASE_URL && (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://'))) {
      url = new URL(`${API_BASE_URL}/api/products`);
    } else {
      const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5194';
      url = new URL(`${API_BASE_URL}/api/products`, base);
    }
    if (category && category !== 'All') url.searchParams.append('category', category);
    if (includeHidden) url.searchParams.append('includeHidden', 'true');
    return apiFetch(url);
  },
  getSecretProducts: async () => apiFetch(`${API_BASE_URL}/api/products/secret`),
  getProductById: async (id) => apiFetch(`${API_BASE_URL}/api/products/${id}`),
  getRoastDate: async (id) => apiFetch(`${API_BASE_URL}/api/products/roast-date/${id}`),
  createProduct: async (productData) => apiFetch(`${API_BASE_URL}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  }),
  updateProduct: async (id, productData) => apiFetch(`${API_BASE_URL}/api/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productData),
  }),
  deleteProduct: async (id) => apiFetch(`${API_BASE_URL}/api/products/${id}`, {
    method: 'DELETE',
  }),
  getOrders: async (email) => {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    return apiFetch(`${API_BASE_URL}/api/orders${query}`);
  },
  getOrderById: async (id) => apiFetch(`${API_BASE_URL}/api/orders/${id}`),
  createOrder: async (orderData) => apiFetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData),
  }),
  updateOrderStatus: async (id, status) => apiFetch(`${API_BASE_URL}/api/orders/${id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }),
  getJournal: async () => apiFetch(`${API_BASE_URL}/api/journal`),
  saveJournalEntry: async (entry) => apiFetch(`${API_BASE_URL}/api/journal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  }),
  getPreviousNote: async (productId) => {
    const response = await fetch(`${API_BASE_URL}/api/journal/previous/${productId}`, {
      credentials: 'include',
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Lỗi server: ${response.status}`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  },
  getToppingStats: async () => apiFetch(`${API_BASE_URL}/api/orders/stats/toppings`),
};
