import { describe, expect, it } from "vitest";
import { LlmRateLimitError, LlmTimeoutError, normalizeLlmError } from "./error.js";

describe("normalizeLlmError", () => {
  it("recognizes a provider 429 nested inside an AI SDK retry error", () => {
    const providerError = Object.assign(new Error("quota exhausted"), { statusCode: 429 });
    const retryError = Object.assign(new Error("failed after retries"), {
      aggregateErrors: [providerError],
    });

    expect(normalizeLlmError(retryError)).toBeInstanceOf(LlmRateLimitError);
  });

  it("preserves errors that are not rate-limit errors", () => {
    const error = new Error("invalid structured output");
    expect(normalizeLlmError(error)).toBe(error);
  });

  it("recognizes a timeout nested inside an AI SDK retry error", () => {
    const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
    const retryError = Object.assign(new Error("failed after retries"), { cause: timeout });

    expect(normalizeLlmError(retryError)).toBeInstanceOf(LlmTimeoutError);
  });
});
