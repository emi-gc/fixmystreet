// One helper keeps the request format and error messages the same across screens.
export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const options = { method, signal, credentials: "same-origin" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not connect to FixMyStreet. Check your connection and try again.");
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error || "FixMyStreet could not complete the request. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}
