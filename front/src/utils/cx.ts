import { extendTailwindMerge } from "tailwind-merge";

const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display-xs", "display-sm", "display-md", "display-lg", "display-xl"],
    },
  },
});

export function cx(...classes: Array<string | false | null | undefined>): string {
  return mergeClasses(classes.filter(Boolean).join(" "));
}
