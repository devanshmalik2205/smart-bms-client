const API_BASE = import.meta.env.VITE_API_BASE_URL;

export async function healthCheck() {
  console.log("API_BASE =", API_BASE);

  const response = await fetch(
    `${API_BASE}/api/health`
  );

  console.log("URL =", `${API_BASE}/api/health`);

  const text = await response.text();
  console.log(text);

  return text;
}