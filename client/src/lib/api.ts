export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown };

const NO_REFRESH = ["/auth/login", "/auth/refresh"];

let refreshPromise: Promise<boolean> | null = null;

async function sendRefresh(): Promise<boolean> {
  const res = await fetch("/api/auth/refresh", { method: "POST" });
  return res.ok;
}

async function lockedRefresh(): Promise<boolean> {
  if (!navigator.locks) return sendRefresh();
  return navigator.locks.request("auth-refresh", sendRefresh);
}

function refreshSession(): Promise<boolean> {
  refreshPromise ??= lockedRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  { body, headers, ...options }: ApiOptions = {},
): Promise<T> {
  const requestHeaders = new Headers(headers);
  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const send = () =>
    fetch(`/api${path}`, {
      ...options,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let res = await send();

  if (res.status === 401 && !NO_REFRESH.includes(path)) {
    if (await refreshSession()) res = await send();
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(data?.message ?? "Something went wrong", res.status, data);
  }

  return data as T;
}