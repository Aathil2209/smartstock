// Base URL of the Express backend.
// Override with VITE_API_URL in a .env file if the server runs elsewhere.
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default API;
