/**
 * Thin authenticated HTTP client for the CareThread NestJS API.
 * Logs in with hospital-admin (or doctor) credentials from env.
 */
export class CareThreadClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly email: string,
    private readonly password: string,
  ) {}

  async ensureAuth(): Promise<void> {
    if (this.accessToken) return;
    const res = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: this.email, password: this.password }),
    });
    if (!res.ok) {
      throw new Error(`CareThread login failed (${res.status}): ${await res.text()}`);
    }
    const data = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    this.accessToken = data.accessToken;
    this.refreshToken = data.refreshToken;
  }

  async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<T> {
    await this.ensureAuth();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (res.status === 401 && this.refreshToken) {
      await this.refresh();
      return this.request(method, path, body);
    }

    if (!res.ok) {
      throw new Error(`${method} ${path} failed (${res.status}): ${await res.text()}`);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  private async refresh(): Promise<void> {
    const res = await fetch(`${this.baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: this.refreshToken }),
    });
    if (!res.ok) {
      this.accessToken = null;
      this.refreshToken = null;
      throw new Error('Token refresh failed');
    }
    const data = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    this.accessToken = data.accessToken;
    this.refreshToken = data.refreshToken;
  }
}
