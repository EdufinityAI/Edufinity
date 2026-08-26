export function isExplicitlyOutOfScope(message: string): boolean {
  return /\b(?:what(?:'s| is)?\s+(?:the\s+)?weather|weather\s+(?:like|today|tomorrow)|forecast|temperature\s+(?:today|outside)|is it\s+(?:raining|sunny))\b/i.test(message);
}
