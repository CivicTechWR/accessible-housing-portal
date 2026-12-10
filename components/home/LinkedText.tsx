import type { ComponentProps } from "react";

import type { TextWithLinks } from "@/sites/site";

/** Renders site copy that mixes plain text and links. Every link gets `linkProps`. */
export function LinkedText({
  text,
  linkProps,
}: {
  text: TextWithLinks;
  linkProps: Omit<ComponentProps<"a">, "href" | "children">;
}) {
  return text.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : (
      // The parts are fixed copy that is never reordered, so the position is a stable key.
      <a key={index} href={part.href} {...linkProps}>
        {part.text}
      </a>
    ),
  );
}
