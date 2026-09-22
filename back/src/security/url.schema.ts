import { z } from "zod";

export const safeExternalUrlSchema = z.url().superRefine((value, context) => {
  const url = new URL(value);
  if (url.protocol !== "https:") {
    context.addIssue({ code: "custom", message: "External resources must use HTTPS" });
  }
  if (url.username || url.password) {
    context.addIssue({ code: "custom", message: "External resource URLs cannot contain credentials" });
  }
});
