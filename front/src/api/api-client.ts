import { ApiError } from "@/api/api-error";
import type { TokenProvider } from "@/auth/token-provider";

type ResponseParser<T> = (payload: unknown) => T;

type RequestOptions<T> = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  parser: ResponseParser<T>;
  signal?: AbortSignal;
  timeoutMs?: number;
};

type ErrorPayload = {
  error?: string;
  message?: string;
  details?: unknown;
};

export class ApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly tokenProvider: TokenProvider,
    private readonly defaultTimeoutMs: number,
  ) {}

  async request<T>(path: string, options: RequestOptions<T>): Promise<T> {
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort(options.signal?.reason);
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });

    const timeout = window.setTimeout(
      () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
      options.timeoutMs ?? this.defaultTimeoutMs,
    );

    try {
      const token = await this.tokenProvider.getAccessToken();
      const headers = new Headers({ Accept: "application/json" });
      if (options.body !== undefined) headers.set("Content-Type", "application/json");
      if (token) headers.set("Authorization", `Bearer ${token}`);

      const response = await fetch(this.resolveUrl(path), {
        method: options.method ?? "GET",
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller.signal,
      });

      const payload = await readResponsePayload(response);

      if (!response.ok) {
        const errorPayload = toErrorPayload(payload);
        // A tokenless request can briefly occur while Clerk restores the client
        // session. Only a token that the API explicitly rejects is invalid.
        if (response.status === 401 && token) this.tokenProvider.clearSession();

        throw new ApiError(
          errorPayload.message || messageForStatus(response.status),
          response.status,
          errorPayload.error,
          errorPayload.details,
        );
      }

      try {
        return options.parser(payload);
      } catch (error) {
        throw new ApiError(
          "Edufinity returned an unexpected response.",
          502,
          "invalid_response",
          error,
        );
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (controller.signal.aborted) {
        throw new ApiError("The request took too long. Please try again.", 408, "request_timeout");
      }
      throw new ApiError("Unable to reach Edufinity. Check your connection and try again.", 0, "network_error", error);
    } finally {
      window.clearTimeout(timeout);
      options.signal?.removeEventListener("abort", onExternalAbort);
    }
  }

  resolveUrl(path: string): string {
    return `${this.baseUrl.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
  }
}

async function readResponsePayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return response.json();

  const text = await response.text();
  return text ? { message: text } : null;
}

function toErrorPayload(payload: unknown): ErrorPayload {
  if (!payload || typeof payload !== "object") return {};
  return payload as ErrorPayload;
}

function messageForStatus(status: number): string {
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have access to this resource.";
  if (status === 404) return "The requested resource was not found.";
  if (status === 429) return "Edufinity is busy right now. Please try again shortly.";
  return "Edufinity could not complete that request.";
}
