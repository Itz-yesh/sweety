export async function api(path, method = "GET", body) {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && !["login", "me"].includes(path))
      window.location.reload();
    throw Object.assign(new Error(data.error), { status: response.status });
  }
  return data;
}
export const format = (
  date,
  options = { month: "short", day: "numeric", year: "numeric" },
) =>
  new Date(date).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
export const shift = (date, n) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
