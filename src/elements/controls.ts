import { NOTE_FIELD } from "../core/blocks.ts";
import type { AnsweredFields } from "./base.ts";
import { type Child, h } from "./dom.ts";
import { format, type Strings } from "./strings.ts";

/** Pieces the interactive elements share: their CSS, the submit row, and the locked view of what was sent. */

export const controlCss = `
.choices { display: flex; flex-direction: column; gap: 0.4rem; }
.check {
  display: flex; gap: 0.6rem; align-items: flex-start; cursor: pointer;
  padding: var(--_pad-s) 0.7rem;
  background: var(--_bg);
  border: 1px solid var(--_line);
  border-radius: var(--_radius);
}
.check:has(input:checked) { border-color: var(--_accent); background: color-mix(in srgb, var(--_accent) 7%, var(--_bg)); }
.check .text { min-width: 0; flex: 1; }
.check .note { display: block; color: var(--_muted); font-size: 0.9em; }
.check .badge { margin-left: 0.4rem; }
.check[aria-disabled="true"], .check:has(input:disabled) { cursor: default; }
.check input[type="text"] { margin: -0.1rem 0; }

.chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.chip {
  font: inherit; cursor: pointer;
  padding: 0.25em 0.95em;
  color: var(--_accent); background: var(--_bg);
  border: 1px solid var(--_control); border-radius: 999px;
}
.chip:hover:not([aria-disabled="true"]) { background: var(--_surface); }
.chip[aria-disabled="true"] { opacity: 0.55; cursor: default; }
.chip[aria-pressed="true"] { opacity: 1; font-weight: 600; border-color: var(--_accent); background: color-mix(in srgb, var(--_accent) 12%, var(--_bg)); }

.pros, .cons { list-style: none; padding: 0; margin: 0.5rem 0 0; }
.pros li, .cons li { position: relative; padding-left: 1.3em; }
.pros li::before, .cons li::before { position: absolute; left: 0.2em; font-weight: 700; }
.pros li::before { content: "+"; color: var(--_ok); }
.cons li::before { content: "\\2212"; color: var(--_risk); }

.option { display: flex; flex-direction: column; overflow-wrap: anywhere; }
.option > .row { margin-top: auto; padding-top: var(--_gap); }
.option .badge { max-width: 100%; white-space: normal; }
.option .btn, .questionnaire .btn { min-height: 44px; max-width: 100%; overflow-wrap: anywhere; }
.panel[data-selected] { border-color: var(--_accent); background: color-mix(in srgb, var(--_accent) 8%, var(--_bg)); }
.panel[data-dim] { opacity: 0.6; }
.btn[aria-disabled="true"] { opacity: 0.6; cursor: default; }

.form-panel { display: flex; flex-direction: column; gap: var(--_gap); }
.form-panel > .title { font-size: 1.1em; font-weight: 650; }
.questionnaire { gap: calc(1.35 * var(--_gap)); overflow-wrap: anywhere; }
fieldset.question { border: 0; min-width: 0; }
.question .label { width: 100%; font-size: 1.1em; font-weight: 650; }
.question .prompt { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; column-gap: 0.6em; }
.question .requirement { font-size: 0.83em; font-weight: 400; color: var(--_muted); }
.question .hint { color: var(--_muted); font-size: 0.9em; }
.question .choices, .question textarea { margin-top: calc(0.55 * var(--_gap)); }
.question .choices { gap: calc(0.7 * var(--_gap)); }
.question .cards {
  display: grid; gap: inherit;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr));
}
.question .cards:has(.note) { grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); }
.question .cards:empty { display: none; }
.question .check { min-width: 0; min-height: 44px; padding: calc(0.8 * var(--_pad)) var(--_pad); align-items: center; }
.question .check:has(.note) { align-items: flex-start; }
.question .check:has(:checked) { box-shadow: inset 0 0 0 1px var(--_accent); }
.question .check:has(:focus-visible) { outline: 2px solid var(--_warn); outline-offset: 2px; }
.question .check input:is([type="checkbox"], [type="radio"]) { width: 1.18em; height: 1.18em; font: inherit; margin: 0; }
.question .check:has(.note) input { margin-top: 0.2em; }
.question .check .text { font-weight: 600; }
.question .check .note { margin-top: var(--_pad-s); font-weight: 400; font-size: 0.95em; }
.question .check .badge { white-space: normal; max-width: calc(100% - 0.4rem); }
.question .custom { position: relative; }
.question .custom label { display: flex; cursor: pointer; }
.question .custom label::after { content: ""; position: absolute; inset: 0; }
.question .custom .other { min-width: 0; position: relative; }
fieldset.question > .heading { margin-bottom: calc(0.5 * var(--_gap)); }
/* Every Send sits at the right end of its row, with the progress at the left; "Sent." appears between them. */
.form-panel > .row { justify-content: flex-end; }
.form-panel > .row .status:empty { position: absolute; }
.form-panel > .row .progress { margin-inline-end: auto; font-variant-numeric: tabular-nums; }
.note-field { display: flex; flex-direction: column; gap: 0.3rem; }
/* Options stack the note box straight above the cards: the gap keeps the box's focus ring clear of them. */
.note-send { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.5rem; margin-bottom: var(--_gap); }
.note-send .note-field { flex: 1 1 16rem; }
.note-send .btn { min-height: 44px; }
/* The locked view: the comments that were sent above the cards, "Sent." below them. */
.status + .grid, .grid + .status:not(:empty) { margin-top: 0.5rem; }
.note-field .label { font-weight: 600; }
.sent-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
`;

/** The send button with its live status line, and the progress line a gathering element fills in. */
export function submitRow(label: string): {
  row: HTMLElement;
  progress: HTMLElement;
  button: HTMLButtonElement;
  status: HTMLElement;
} {
  const progress = h("span", { part: "progress", class: "status progress", "aria-live": "polite" });
  const button = h("button", { type: "submit", part: "submit", class: "btn" }, label);
  const status = h("span", { part: "status", class: "status", role: "status", "aria-live": "polite" });
  return { row: h("div", { part: "actions", class: "row" }, progress, status, button), progress, button, status };
}

/** How much is answered; while something is open, it adds that blanks are fine, since nothing blocks a send. */
export const progressText = (
  strings: Strings,
  key: "formProgress" | "pickProgress",
  done: number,
  total: number,
): string => format(strings[key], { done, total }) + (done < total ? strings.blanksFine : "");

/** The fixed "Other comments" box above a submit button: its text is sent as the reserved `note` field when not blank. */
export function noteBox(label: string, value: string, onInput: (text: string) => void): HTMLElement {
  const box = h("textarea", {
    part: "note",
    class: "note-box",
    maxlength: 1024,
    rows: 2,
    value,
  });
  box.addEventListener("input", () => onInput(box.value));
  return h("label", { part: "note-field", class: "note-field" }, h("span", { class: "label" }, label), box);
}

/** The reserved field for a note, or nothing when blank. */
export const noteField = (text: string): [string, string][] => (text.trim() ? [[NOTE_FIELD, text.trim()]] : []);

/** A draft has no default submit button: Enter on an input would otherwise click it implicitly. */
interface ExplicitSend {
  button: HTMLButtonElement;
  send: () => void;
}

export function sendingForm(
  action: (() => void) | ExplicitSend,
  props: Record<string, string>,
  ...children: Child[]
): HTMLFormElement {
  const form = h("form", { novalidate: true, ...props }, ...children);
  const onSend = typeof action === "function" ? action : action.send;
  if (typeof action !== "function") {
    action.button.type = "button";
    action.button.addEventListener("click", onSend);
  }
  form.addEventListener("submit", (event) => {
    // With just one text input the browser can still submit the form without a button.
    event.preventDefault();
    if (typeof action === "function") onSend();
  });
  form.addEventListener("keydown", (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onSend();
    }
  });
  return form;
}

/** The first value submitted under a name, or undefined. */
export const fieldOf = (fields: AnsweredFields | undefined, name: string): string | undefined =>
  fields?.find(([key]) => key === name)?.[1];

/** What a locked element shows: each submitted field as a label and its value. */
export function sentList(fields: AnsweredFields, skip: string[] = []): HTMLElement {
  return h(
    "dl",
    { part: "sent", class: "sent" },
    fields
      .filter(([name]) => !skip.includes(name))
      .map(([name, value]) => h("div", null, h("dt", null, name), h("dd", null, value))),
  );
}

/** A tone-coloured "Sent" marker for a locked element. */
export const sentBadge = (text: string): HTMLElement =>
  h("span", { part: "badge", class: "badge", "data-tone": "ok" }, `✓ ${text}`);
