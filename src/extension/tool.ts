import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineTool } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import type { BetterShow } from "./controller.ts";

const AUTHORING = fileURLToPath(new URL("./authoring.md", import.meta.url));
const USAGE = "show_doc: give paths and a short reason for the user, or help:true for syntax.";

export const DESCRIPTION =
  `${USAGE} Returns without waiting. ` +
  'view "edit" (default): $PI_BETTER_SHOW_EDITOR or editor; saves return as diffs. view "page": browser for images, Markdown or sandboxed HTML/TSX/JSX. Markdown, HTML and React pages have a feedback panel. ' +
  "Fences: mermaid, diff, cards, options, form, review, mindmap, suggest, checklist, table, steps, stats, tree. Block problems appear on show and write or edit of a .md file. " +
  "Use one final form for several questions; options sends immediately: never repeat the same decision. (no answer) is not approval. " +
  `For unfamiliar blocks, HTML forms or React read ${AUTHORING}.`;

export const parameters = Type.Object({
  paths: Type.Optional(Type.Array(Type.String(), { minItems: 1 })),
  reason: Type.Optional(Type.String()),
  view: Type.Optional(Type.Union([Type.Literal("page"), Type.Literal("edit")])),
  help: Type.Optional(Type.Boolean()),
});

export const showDocTool = (show: BetterShow) =>
  defineTool({
    name: "show_doc",
    label: "Show document",
    description: DESCRIPTION,
    parameters,
    // pi runs the calls of one assistant message in parallel; a `write` issued beside this call would not have
    // finished when it reads the file ("cannot read"). Sequential runs the calls in order, the write first.
    executionMode: "sequential",
    async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
      if (params.help) {
        const text = `${USAGE}\n${await readFile(AUTHORING, "utf8")}`;
        return { content: [{ type: "text", text }], details: { opened: [] } };
      }
      if (!params.paths?.length || params.reason === undefined) throw new Error(USAGE);
      show.setContext(ctx);
      const result = await show.show(ctx.cwd, params.paths, params.reason, params.view);
      return { content: [{ type: "text", text: result.text }], details: { opened: result.opened } };
    },
  });
