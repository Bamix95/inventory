export async function getHealth(): Promise<{ message: string }> {
  const res = await fetch("/api/health");
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}