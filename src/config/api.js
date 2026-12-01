const configuredOrigin = import.meta.env.VITE_API_ORIGIN || "https://api.thebusinessticket.com";

export const API_ORIGIN = configuredOrigin.replace(/\/$/, "");
export const API_BASE_URL = `${API_ORIGIN}/api`;

export const mediaUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  const normalized = String(path).replace(/^\/+/, "");
  if (normalized.startsWith("systems/") || normalized.startsWith("avatars/")) {
    return `${API_BASE_URL}/media/public/${normalized}`;
  }

  return `${API_ORIGIN}/${normalized}`;
};
