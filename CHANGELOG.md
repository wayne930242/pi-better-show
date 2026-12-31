# Changelog

## 0.15.0 - 2026-12-31

- A reader that fetches the listed documents can say so on `better-show:reader`: pages open in the browser as before, and every listed document stays readable after its tab is closed.
- A block the agent rewrote opens unanswered, also while its tab stays open; until now the answer to the old one locked it.

## 0.14.0 - 2026-12-30

- A viewer that shows the documents itself can say so on `better-show:viewer`: `show_doc` then opens no browser tab, and the page server stays up while the viewer is there. Editor documents open as before.

## 0.13.0 - 2026-12-29

- `show_doc` with `help: true` explains Markdown blocks, HTML form answers and React pages without opening a document.

## 0.12.0 - 2026-12-23

Hosts that check answers with `validateAnswer` accept the new shapes when their pin moves: a question or pick group left open, and an `options` answer that carries only `pi-note`.

- A `form` or a grouped `review` can now be sent with nothing picked. `required: true` shows a question as “requested” and never blocks Send; what is left open reaches the agent as `(no answer)`.

- `options` has a “Send comments only” button beside its comments box, for a reader who wants none of the options. The agent reads `User picked none of the options.` and the comments.

- The Send button of every block now sits at the right end of its row, with progress at the left. A grouped `review` shows how many groups have a pick.

- A page draws each block once when it opens, instead of six times. A page with a 2,000-row table is ready about 40% sooner.

- `configure({ strings })`: `atLeastOne`, `requiredProgress` and `unanswered` are gone; `blanksFine`, `pickProgress` and `sendNote` are new.

## 0.11.0 - 2026-12-16

- Pressing Enter on a `form` choice or in its Other field keeps the draft open. Use the send button or Ctrl/Cmd+Enter to submit.

- `form` now shows selectable cards, question types, requirements and progress before one final submission. Standalone `options` buttons say “Choose and send” because they send immediately.

## 0.10.6 - 2026-12-13

- `configure({ linkUrl })` lets a host rewrite an inline link's destination, or return `undefined` to show only its label as plain text. Without it, http(s) links open as before.

## 0.10.5 - 2026-12-10

- Markdown pages now have a **Copy Markdown** button that copies the whole file as it is on disk when clicked.

## 0.10.4 - 2026-12-05

- In `options`, the Other comments box keeps a gap above the option cards, so its focus ring is no longer drawn under them.

## 0.10.3 - 2026-12-01

- Shortened the `show_doc` tool description. The full block syntax and React helpers are in a local authoring reference that ships with the package.

## 0.10.2 - 2026-11-26

- An answer that does not reach the agent (for example when pi reloaded and the page server is gone, which the browser reports as `Failed to fetch`) now leaves a notice with the message the agent would have read and a Copy button, so it can be pasted into pi. The feedback panel has its own Copy button beside Send.

## 0.10.1 - 2026-11-26

- Pick a review item while its picture is enlarged. The same choice appears on the page and in the submitted answer.

## 0.10.0 - 2026-11-26

Minor bump: a `review` has a new `pickMode` and a `group` per item, and its answer may carry one `picked:<group>` field per group or several `picked` fields. Hosts that validate or show review answers take the new fields when their pin moves.

- A `review` can now ask for one pick per group (`pickMode: grouped`, with a `group` on each item) or any number of picks (`pickMode: multi`). The reply lists every pick. Existing `pick` labels still select one favourite.

## 0.9.0 - 2026-11-25

Minor bump: `Strings` has new lightbox words (hosts that build their own strings add them). The `review` answer's shape is unchanged.

- A review's lightbox steps through the review's pictures: Previous and Next, or the left and right arrow keys outside the comment box, wrap at the ends and skip pictures that failed to load. Beside the picture sits that item's comment box, kept in step with the box on the page, so feedback on one picture can be written while it is enlarged. On a narrow screen the box goes below the picture. `Strings` has new words `previousImage`, `nextImage`, and `imagePosition` (hosts that build their own strings add them); new parts `lightbox-image`, `lightbox-title`, `position`, `nav`, `previous`, `next`, `lightbox-comment`.

## 0.8.0 - 2026-11-24

Minor bump: `checkBlocks` takes a new optional `mermaidNotes` hook and the server exports `diagramNotes` and `svgNotes`; `Strings` has new diagram words (hosts that build their own strings add them). The `feedback` answer's shape is unchanged.

- Diagrams draw with the element tokens in the built-in light and dark schemes, accent and muted included, so label boxes match the page in dark mode and labels keep their contrast in light mode. Edges keep the 50% foreground/background mix (at least 3:1).
- Diagram padding is 20 instead of 40; the font stack adds PingFang TC, Noto Sans TC, and Microsoft JhengHei, and a source with Han characters marks the SVG `xml:lang="zh-Hant"`.
- A diagram's alt text, the overlay's label, and the SVG's `<title>` and `<desc>` describe the diagram: its type, title, node count, and first edges (separate chains joined with "; "), in English or Traditional Chinese.
- A drawing more than 1.25 times wider than its panel keeps its own size and the panel scrolls, judged again when the panel resizes or becomes visible; the comment overlay stays aligned.
- `show_doc` warns, without blocking, when a diagram is crowded (more than 9 nodes or 12 edges in a flowchart, 5 lifelines, 8 entities or classes) or wider than 900px. Each diagram is drawn once per check.

## 0.7.2 - 2026-11-13

Follow-ups from the 0.7.1 review of diagram comments. The `feedback` answer's shape is unchanged; two quotes read differently where they used to be ambiguous.

- Edges still alike after their ends are named are numbered after a run of `#` that no label or id of the diagram has, so a number never reads as part of a label. Beside a node labelled `B #1`, two edges `A → B` read `A → B ##1` and `A → B ##2` (before `A → B #2` and `A → B #3`, next to the edge `A → B #1` that goes to `B #1`). A diagram without a `#` in its labels numbers as before (`#1`, `#2`).
- Two diagram drafts never share a quote after the reload an agent's edit causes. A diagram quote whose own diagram changed keeps its position, which another draft's diagram may now have; that quote adds ` (from an earlier version of the page)` (then ` #2`, ` #3` if still alike) in the panel and in the message, and a new comment on the element now at that position is a draft of its own instead of reopening the old one. The comments are untouched.
- Escape in the feedback panel that ends an input method's composition (`isComposing`, or `keyCode` 229) stays with the input method instead of returning focus to the diagram.
- A diagram's buttons are described for screen readers: the group says the arrow keys move between its elements (`aria-describedby` on an SVG `desc`; the new `diagramKeys` string, overridable through `configure({strings})`). The DOM keeps the drawing layers, which the hit test needs.

## 0.7.1 - 2026-11-13

Fixes from the reviews of diagram comments; the `feedback` answer and the quote format are unchanged.

- A diagram is one tab stop instead of one per node, edge, and group. The arrow keys move through its elements in reading order (along the flow, then across it, an edge between the elements it joins), Home and End jump to the first and last, and Tab comes back to the element last focused. After Enter opens the panel on the comment box, Escape returns to the element. `diagramMap` lists targets in that order, and `pbs-diagram` draws groups below edges below nodes whatever the order. `pbs-diagram-target` is dispatched from the element's button, so `composedPath()[0]` is where a host returns focus.
- A diagram comment in the panel's draft finds its diagram again after the reload an agent's edit causes: when diagrams were added or removed before it, the quote names the new position, in the panel and in the message. A diagram whose own source changed keeps the position the quote has. The draft keeps the diagram's source beside the quote; it is never sent.
- Quotes no longer show renderer ids. Two composite states with one title scope their inner `[*]` as their own quotes read (`node: start (in Work (W1))`, before `start (in Work) (_start2)`); a `[*]` beside a state named `start` or `end` reads `start ([*])` and the state keeps its plain name (before `start (_start)` and `start (start)`).
- An edge names its ends as their own quotes do: `edge: Check (A) → Done` instead of `edge: Check → Done (A → C)`, and `edge: One (S1) → One (S2)` instead of `edge: One → One`. Endpoint ids remain only for ends that read alike across kinds (a node and a group with one title).
- The page server answers 413 to an answer over 1 MB after reading what the client sends (dropping it), and cuts the connection only past 16 MB. Before, it closed while the client was still sending, and the reset often lost the 413: the panel showed a network error instead.

## 0.7.0 - 2026-11-12

Minor bump: `Configuration` has a new optional `diagramMap` hook and `FeedbackWords` a new `hintDiagram` word (hosts that build their own words add it); the `feedback` answer's shape is unchanged.

- Comment on a diagram, not only on selected text. On a Markdown page, a node, an edge (its line or its label box), or a subgraph title in a flowchart or state diagram is a button over the image: click it, or Tab to it and press Enter or Space, and it goes into the feedback panel as a quote. The agent reads it in the diagram's own words: `> [Diagram 2, stateDiagram-v2] edge: Paid → Refunded "money back"` (the diagram's position on the page and its type, then `node: <label>`, `edge: <from> → <to>` plus the edge's label in quotes, or `group: <title>`). Quotes from selected text are unchanged. A quote names exactly one element, and the same element is not added twice: when two elements of a diagram would read alike, the quote adds a suffix, the node or group id (`node: Check (B)`), an edge's endpoint ids (`edge: Check → Done (A → C)`), or, for the same edge drawn twice, a number in drawing order (`#1`, `#2`); unique elements keep the plain form. A state diagram's `[*]` reads `start` and `end`; with several, each inside a composite state is scoped (`node: start (in Active)`). Mermaid entity codes in labels (`#quot;`) are decoded. A host whose `diagramMap` throws, or does not return a promise, leaves the image drawn. Hover and focus tint the element without moving anything.
- Elements: `configure({ diagramMap })` and the `DiagramMap`, `DiagramTarget`, and `DiagramShape` types; `pbs-diagram` dispatches `pbs-diagram-target` with `{kind, text}`. Elements still parse no markup: the host reads the drawing (the extension's page fetches the diagram SVG and maps it). Other diagram types stay plain images. Pages in a frame (`.html`, `.tsx`) comment on selected text only.

## 0.6.1 - 2026-11-12

Windows support for opening pages and documents; macOS and Linux behave as before.

- Pages open in the default browser through `rundll32 url.dll,FileProtocolHandler`, run by absolute path from `%SystemRoot%\System32` (so a `rundll32` earlier on PATH is never used) with the URL as one argument and no shell, so `&` and `%` in it are passed as written. Before, Windows ran `xdg-open`, which it does not have, and `show_doc` failed.
- Whether a command is on PATH is answered on Windows by scanning PATH for `.exe` and `.com`, without `sh`. A `.cmd` shim (VS Code puts `code.cmd` on PATH) counts as absent, because Node starts it only through a shell; set `PI_BETTER_SHOW_EDITOR` to the editor's `.exe` path to use it. On Windows a backslash in `PI_BETTER_SHOW_EDITOR` is part of the path, not an escape.
- Edit view on Windows: with neither `PI_BETTER_SHOW_EDITOR` nor VS Code, each file opens in Notepad (absolute path). Without `diff` on PATH (Git for Windows keeps it out of the PATH it adds), the user's edits are diffed with `git diff --no-index`, whose header lines and hunk-header context are taken out, so the agent gets the same hunks as from `diff -U0`. `core.autocrlf` is turned off for it, so a change of line endings alone is still reported; a binary change reports git's `Binary files … differ` line.

## 0.6.0 - 2026-11-11

Minor bump: the exported `Deps` has a new required `schedule(run, ms)` (returns a cancel function); hosts that build their own `Deps` add it, or spread `defaultDeps()`.

- Edit view: the user's saves are coalesced. Instead of one message per save, the agent gets the net diff of each file from the version it last saw, once: with the next run when idle (through `before_agent_start`), or steered in after the saves settle for 3 s while the agent works. Several files make one message with a section per file; a change undone before the report sends nothing; the user is told once that edits wait for their next message. A shell command's window joins the same report instead of sending its own. Before the agent writes or edits a file the user changed, that file's change goes out at once. Diffs longer than 200 lines are cut with a count of the lines left out.

## 0.5.2 - 2026-11-10

Documentation only; no code changes. (0.5.1 was tagged but not published: its package test still expected no `pi.image`.)

- The README is shorter: what `show_doc` does, the block kinds, screenshots of four example pages (`examples/readme-*.md`), and the measured token savings of blocks against an equivalent HTML page (`scripts/token-bench.sh`). The API and extension details moved to `docs/reference.md`.
- `pi.image` gives the pi package gallery a preview.

## 0.5.0 - 2026-11-09

Minor bump. Hosts upgrade core and elements together: an older `validateAnswer` refuses an answer that carries a non-blank `pi-note`, so the Other comments box would fail to send.

- `checkBlocks(markdown, options?)` and `formatProblems` in core: for each block, the problems an author needs to fix, with the line in the Markdown file, the key path, a message, and `error` or `warning`. Errors: every invalid block (YAML errors at the line that caused them, a flow map broken by an unquoted ` #` at the line that opened it, tree and mindmap errors at their line), a diagram the `mermaid` hook refuses. Warnings: a plain value cut short by ` #` (silently parsed as a YAML comment), an unknown key at any level the converters read (with the known keys and a near-miss suggestion), a fence that never closes. `BlockProblem` and `CheckOptions` are exported.
- `show_doc` appends the block problems of each Markdown document it opens, page or edit view, after its usual text (`Block problems in notes.md:` then one line per problem); the text is unchanged when there are none.
- A `write` or `edit` of a `.md` file that holds a block fence returns the same list in the tool's own result, so the agent sees it at once. The checker, the YAML parser, and Mermaid load on first use; files without block fences cost a regular expression.
- Mermaid is checked in the extension with `beautiful-mermaid` (diagram type and what it can draw); core takes the check as a hook and stays free of it.

- Every submittable block (`pbs-form`, `pbs-review`, `pbs-checklist`, and `pbs-options` on a pick, with their React wrappers) shows a fixed free-text box "Other comments" (`其他意見` in Traditional Chinese, key `otherComments` in `configure({strings})`). Its trimmed text goes out in the same answer as the reserved field `pi-note` (`NOTE_FIELD`, namespaced like `pi-kind`, exported from core); a blank box sends no field. A locked element shows the note that was sent.
- `validateAnswer` accepts at most one `pi-note` field on every interactive kind, under the usual 1,024-character cap, and does not let it count as an answer or toward the 64-field cap. A form question or checklist item named `pi-note` does not parse (and `validateAnswer` refuses a hand-built block that has one), so the field cannot collide.
- `encodeAnswer` appends `Other comments: <text>` after the text of any non-feedback answer that carries `pi-note`.
- `toText` tells the reader that other comments are welcome in the reply of options, forms, reviews (with or without pick), and checklists. In `pbs-options` the box sits above the options, since a pick sends at once.

## 0.4.0 - 2026-11-08

Additive, with fixes and a performance change.

- `tree` block: an indented directory tree (two spaces per level, the first line the root, a folder ends with `/`, optional `{new|changed|removed|focus|risk}` tags and a ` # note`, `… N more` for cut entries). Core parses it to `TreeData` (limits: 2,000 nodes, 32 levels; `TREE_TAGS`, `TREE_LIMITS`), `tree` joins `BLOCK_KINDS` and `DISPLAY_KINDS`, and `toText` draws it in `tree` style (in a fence on Discord).
- `pbs-tree` element (and `PbsTree` in the React wrappers): ARIA tree, folders collapse and expand, tag badges, notes, entry counts, expand all and collapse all; folders deeper than 2 start closed unless something under them is tagged.
- `pbs-tree` script, a `bin` of the package: `npx pbs-tree [dir]` prints the fence. Flags `-L -d -a -I -P --dirsfirst --filelimit --prune` follow Linux `tree`; `--gitignore` and `--changed-since <rev>` (tags from `git diff --name-status`) are additions. Plain JavaScript, node built-ins only; runs under node and bun.
- The `show_doc` description teaches `tree` and `pbs-tree`.
- The extension loads on demand. Importing and installing it no longer loads the page server, the Markdown renderer (markdown-it), Mermaid (beautiful-mermaid), the page bundler (esbuild, React), or the YAML parser; they load on the first `show_doc` call that opens a page. An idle pi session pays for the tool registration and the bus listeners only: the import cost drops from about +72 MB RSS to about +41 MB, of which about 23 MB is Node's TypeScript loader and 11 MB is typebox, both already in a pi process. `createPageServer` exported from `./extension` now loads the server on its first call and has the same signature.
- `show_doc` no longer fails with "cannot read" when it is issued in the same assistant message as the `write` that creates its file. pi runs the calls of one message in parallel, so `show_doc` read the file before the write finished (it did not depend on an absolute or relative path). The tool is now sequential: the write finishes first.
- Review fixes: two first `show_doc` calls at once start one page server, not two (the second leaked its port); `pbs-tree` keeps a file named like `a #` with tags readable as name and tags; `validateAnswer` refuses an answer whose `kind` is not a string or whose `fields` are not string pairs, instead of throwing.

## 0.3.1 - 2026-11-08

Fix.

- HTML and TSX pages have the feedback panel again. The panel is mounted in the page around the sandboxed frame; the frame hook reports the user's text selection to the parent (`postMessage`, bounded, accepted only from the page's own frame), so a passage can be commented on and sent with an overall note as a `feedback` answer, as on a Markdown page. The sandbox and CSP are unchanged. The page is named by its HTML `<title>`, else the file name.

## 0.3.0 - 2026-11-08

Additive.

- `INTERACTIVE_KINDS` (`options`, `suggest`, `form`, `checklist`, `review`), exported beside `DISPLAY_KINDS`.
- `toText`: a `checklist` now ends with a reply instruction like the other interactive kinds.
- `toText` takes `lang` (`en` default, `zh-TW`) for the reply instructions; an unknown value is `en`.
- `validateAnswer(block, answer)` checks an untrusted answer against its block and returns `{ ok, reason }`.
- `optionName` is shared by `validateAnswer` and the `options` element.
- Tests: a `multi` form question carries all chosen values; a form, checklist, or review sends nothing until Send; an empty required `multi` question is refused.
