import API from "../api.js";

// Thin wrappers around the existing Express endpoints.
// Endpoints, methods and payloads are unchanged from the original app.

async function request(path, options, fallbackMessage) {
  let response;

  const token = localStorage.getItem("smartstock_token");
  const headers = { ...(options?.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    response = await fetch(`${API}${path}`, { ...options, headers });
  } catch {
    throw new Error(
      `Cannot reach the server at ${API}. Check that the backend is running.`,
    );
  }

  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    localStorage.removeItem("smartstock_token");
    window.location.reload();
  }
  if (!response.ok) {
    throw new Error((data && data.message) || fallbackMessage);
  }

  return data;
}

const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function getProducts() {
  const data = await request("/api/products", undefined, "Could not load products.");
  if (!Array.isArray(data)) throw new Error("Invalid products response from server.");
  return data;
}

export async function getSales() {
  const data = await request("/api/sales", undefined, "Could not load sales.");
  if (!Array.isArray(data)) throw new Error("Invalid sales response from server.");
  return data;
}

export function createProduct(product) {
  return request("/api/products", json("POST", product), "Could not add product.");
}

export function updateProduct(id, product) {
  return request(`/api/products/${id}`, json("PUT", product), "Could not update product.");
}

export function deleteProduct(id) {
  return request(`/api/products/${id}`, { method: "DELETE" }, "Could not delete product.");
}

export function createSale(sale) {
  return request("/api/sales", json("POST", sale), "Could not create sale.");
}

export function createOrder(order) {
  return request("/api/sales/bulk", json("POST", order), "Could not create sale.");
}

export function askAssistant(messages, cart = []) {
  return request("/api/chat", json("POST", { messages, cart }), "The assistant is unavailable right now.");
}

export function getQuote(items, discountCode) {
  return request("/api/sales/quote", json("POST", { items, discountCode }), "Could not calculate the total.");
}
