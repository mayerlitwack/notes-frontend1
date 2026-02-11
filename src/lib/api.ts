const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

export async function apiGet<T = any>(path: string): Promise<T> {
  if (!API_BASE) throw new Error("Missing NEXT_PUBLIC_API_BASE in .env.local");

  const res = await fetch(`${API_BASE}${path}`, { cache: "no-store" });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Request failed ${res.status}: ${text}`);
  }

  return (await res.json()) as T;
}
