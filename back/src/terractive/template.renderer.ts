import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { TerractiveActivity } from "./terractive.schema.js";
import { createCspNonce, requireValidCspNonce } from "../security/csp-nonce.js";

const templates = {
  quiz: { directory: "quiz", file: "quiz.html", variable: "QUIZ_CONFIG" },
  mini_puzzle: { directory: "mini_puzzle", file: "mini_puzzle.html", variable: "PUZZLE_CONFIG" },
  arrow_matching: { directory: "arrow_matching", file: "arrow_matching.html", variable: "MATCHING_CONFIG" },
  category_sort: { directory: "category_sort", file: "category_sort.html", variable: "CATEGORY_SORT_CONFIG" },
  memory_match: { directory: "memory_match", file: "memory_match.html", variable: "MEMORY_MATCH_CONFIG" },
} as const;

export class TerractiveTemplateRenderer {
  constructor(
    private readonly templateRoot = fileURLToPath(new URL("./mini-games", import.meta.url)),
  ) {}

  async render(activity: TerractiveActivity, scriptNonce = createCspNonce()): Promise<string> {
    const nonce = requireValidCspNonce(scriptNonce);
    const definition = templates[activity.type];
    const templatePath = path.join(this.templateRoot, definition.directory, definition.file);
    const template = await readFile(templatePath, "utf8");
    const assignment = new RegExp(`const ${definition.variable} = \\{[\\s\\S]*?^\\};`, "m");

    if (!assignment.test(template)) {
      throw new Error(`Terractive template ${definition.file} has no replaceable ${definition.variable}`);
    }

    const safeConfig = JSON.stringify(activity.config, null, 2)
      .replaceAll("<", "\\u003c")
      .replaceAll("\u2028", "\\u2028")
      .replaceAll("\u2029", "\\u2029");

    return template.replace("<head>", `<head>\n  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; script-src-attr 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; font-src data:; object-src 'none'; base-uri 'none'; form-action 'none'">`)
      .replace("<script>", `<script nonce="${nonce}">`)
      .replace(
      assignment,
      () => `const ${definition.variable} = ${safeConfig};`,
      );
  }
}
