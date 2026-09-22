export class LlmRateLimitError extends Error {
  constructor(cause: unknown) {
    super("The configured AI provider rate limit was reached", { cause });
    this.name = "LlmRateLimitError";
  }
}

export class LlmTimeoutError extends Error {
  constructor(cause: unknown) {
    super("The configured AI provider request timed out", { cause });
    this.name = "LlmTimeoutError";
  }
}

export function normalizeLlmError(error: unknown): Error {
  if (findStatusCode(error) === 429) return new LlmRateLimitError(error);
  if (findErrorName(error, new Set()) === "TimeoutError") return new LlmTimeoutError(error);
  return error instanceof Error ? error : new Error("The AI provider request failed", { cause: error });
}

function findErrorName(error: unknown, seen: Set<unknown>): string | undefined {
  if (!error || typeof error !== "object" || seen.has(error)) return undefined;
  seen.add(error);
  const candidate = error as { name?: unknown; cause?: unknown; aggregateErrors?: unknown; errors?: unknown };
  if (typeof candidate.name === "string" && candidate.name === "TimeoutError") return candidate.name;
  for (const nested of [candidate.cause, candidate.aggregateErrors, candidate.errors]) {
    if (Array.isArray(nested)) {
      for (const item of nested) {
        const name = findErrorName(item, seen);
        if (name) return name;
      }
    } else {
      const name = findErrorName(nested, seen);
      if (name) return name;
    }
  }
  return undefined;
}

function findStatusCode(error: unknown, seen = new Set<unknown>()): number | undefined {
  if (!error || typeof error !== "object" || seen.has(error)) return undefined;
  seen.add(error);

  const candidate = error as {
    statusCode?: unknown;
    status?: unknown;
    cause?: unknown;
    aggregateErrors?: unknown;
    errors?: unknown;
  };

  if (typeof candidate.statusCode === "number") return candidate.statusCode;
  if (typeof candidate.status === "number") return candidate.status;

  for (const nested of [candidate.cause, candidate.aggregateErrors, candidate.errors]) {
    if (Array.isArray(nested)) {
      for (const item of nested) {
        const statusCode = findStatusCode(item, seen);
        if (statusCode !== undefined) return statusCode;
      }
      continue;
    }

    const statusCode = findStatusCode(nested, seen);
    if (statusCode !== undefined) return statusCode;
  }

  return undefined;
}
