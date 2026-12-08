export interface ApiResponse<T> {
  status: number;
  ok: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

interface RawEnvelope<T> {
  ok?: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

/**
 * Stateful HTTP client preserving httpOnly session cookies per simulated user role.
 */
export class RoleHttpClient {
  private readonly cookies = new Map<string, string>();

  constructor(
    public readonly label: string,
    private readonly baseUrl: string,
  ) {}

  private extractCookies(headers: Headers): void {
    const rawList =
      typeof headers.getSetCookie === "function"
        ? headers.getSetCookie()
        : headers.get("set-cookie")
          ? [headers.get("set-cookie") as string]
          : [];

    for (const entry of rawList) {
      const pair = entry.split(";")[0]?.trim();
      if (!pair) continue;
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      if (!val) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
  }

  private cookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const cookie = this.cookieHeader();
    if (cookie) {
      headers.set("Cookie", cookie);
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers,
      redirect: "manual",
    });

    this.extractCookies(res.headers);

    let json: RawEnvelope<T> | null = null;
    try {
      json = (await res.json()) as RawEnvelope<T>;
    } catch {
      return { status: res.status, ok: res.ok };
    }

    return {
      status: res.status,
      ok: Boolean(res.ok && json?.ok),
      data: json?.data,
      error: json?.error,
    };
  }

  async login(
    email: string,
    password: string,
  ): Promise<ApiResponse<{ id: string; role: string; email: string; name: string }>> {
    return this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }
}
