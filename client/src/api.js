import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("token");
  const profileId = localStorage.getItem("profileId");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  if (profileId) cfg.headers["x-profile-id"] = profileId;
  return cfg;
});

// An expired/invalid token on a logged-in session logs the user out everywhere in the app.
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem("token")) window.dispatchEvent(new Event("auth:logout"));
    return Promise.reject(err);
  }
);

export const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";
export const GENRES = ["Action", "Comedy", "Drama", "Thriller", "Sci-Fi", "Romance", "Animation", "Family", "Mystery", "Fantasy"];
export const LANGUAGES = ["Hindi", "Telugu", "Tamil", "Malayalam", "Kannada", "Bengali", "Marathi", "Punjabi", "Gujarati", "Odia", "Assamese", "Urdu", "Kashmiri", "Sindhi", "Nepali", "Bhojpuri", "Maithili", "Sanskrit", "English"];
export const RATINGS = ["G", "PG", "PG-13", "R"];
export const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export default api;
