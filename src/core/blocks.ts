import { inlinePlain } from "./inline.ts";
import {
  entryOf,
  FieldError,
  itemsOf,
  list,
  mappingOf,
  oneOf,
  positiveNumber,
  recommended,
  record,
  text,
} from "./normalize.ts";
import type {
  CardsData,
  ChoiceData,
  FormData,
  OptionsData,
  QuestionData,
  QuestionType,
  ReviewData,
  ReviewItemData,
} from "./types.ts";

/** The show-doc block converters, including the original pi-herdr-doc-review syntax. */

export function cards(data: unknown): CardsData {
  return {
    cards: itemsOf(data, "cards").map((item) => {
      const card = record(item, "card");
      return { title: text(card.title, "title"), tone: text(card.tone, "tone"), body: text(card.body, "body") };
    }),
  };
}

export function options(data: unknown): OptionsData {
  return {
    options: itemsOf(data, "options").map((item) => {
      const option = record(item, "option");
      return {
        title: text(option.title, "title"),
        recommended: recommended(option.recommended),
        body: text(option.body, "body"),
        pros: list(option.pros, "pros"),
        cons: list(option.cons, "cons"),
      };
    }),
  };
}

/**
 * The reserved field every submittable block may add to its answer: the free text from the "Other comments" box.
 * It is omitted when the box is empty, appears at most once, and no form question or checklist item may use the name.
 */
export const NOTE_FIELD = "pi-note";

const QUESTION_TYPES = ["single", "multi", "text"] as const;

function choice(entry: unknown): ChoiceData {
  const raw = entryOf(entry, "label", "choice");
  const label = text(raw.label ?? raw.value, "choice label");
  if (label === undefined) throw new Error("each choice needs a label or a value");
  return {
    value: text(raw.value, "choice value") ?? label,
    label,
    note: text(raw.note, "note"),
    recommended: recommended(raw.recommended),
  };
}

function question(item: unknown): QuestionData {
  const raw = record(item, "question");
  const label = text(raw.label, "label");
  const name = text(raw.name, "name") ?? label;
  if (name === undefined) throw new Error("each question needs a name or a label");
  if (name === NOTE_FIELD) throw new Error('the question name "pi-note" is reserved for the other-comments box');
  const entries: unknown[] = Array.isArray(raw.choices) ? raw.choices : list(raw.choices, "choices");
  const choices = entries.map(choice);
  const type: QuestionType = oneOf(raw.type, QUESTION_TYPES, "type") ?? (choices.length > 0 ? "single" : "text");
  const other =
    raw.other === undefined || raw.other === null
      ? choices.length > 0
      : typeof raw.other === "boolean"
        ? raw.other
        : String(raw.other);
  return {
    name,
    label,
    type,
    hint: text(raw.hint, "hint"),
    required: raw.required === true,
    other: type === "text" ? false : other,
    choices,
  };
}

export function form(data: unknown): FormData {
  const raw = mappingOf(data);
  return {
    title: text(raw.title, "title"),
    submit: text(raw.submit, "submit"),
    questions: itemsOf(data, "questions").map(question),
  };
}

/**
 * Item names: an item's own name, else the next letter no item claims (A, B, C, ..., then numbers);
 * a repeated name gets a number, so every item keeps its own pick value and comment.
 */
export function reviewNames(names: (string | undefined)[]): string[] {
  const claimed = new Set(names.filter(Boolean));
  const taken = new Set<string>();
  let next = 0;
  const free = (): string => {
    for (;;) {
      const name = next < 26 ? String.fromCharCode(65 + next) : String(next + 1);
      next++;
      if (!claimed.has(name)) return name;
    }
  };
  return names.map((name) => {
    const base = name || free();
    let unique = base;
    for (let count = 2; taken.has(unique); count++) unique = `${base}${count}`;
    taken.add(unique);
    return unique;
  });
}

/** An item's name with its label, as the agent reads it: `B (dark header)`. */
export const reviewItemName = (item: { name: string; label?: string }): string =>
  item.label ? `${item.name} (${item.label})` : item.name;

/** Sections in first appearance order. Keep source indices for numbering, comments and pictures. */
export function reviewSections(data: ReviewData): Map<string | undefined, number[]> {
  const sections = new Map<string | undefined, number[]>();
  data.items.forEach((item, index) => {
    const key = data.pickMode === "grouped" ? item.group : undefined;
    const indices = sections.get(key);
    if (indices) indices.push(index);
    else sections.set(key, [index]);
  });
  return sections;
}

/** What the agent reads for a question or pick group left open; English whatever the element's language. */
export const NO_ANSWER = "(no answer)";

const GROUP_PREFIX = "picked:";
export const pickField = (group?: string): string => (group === undefined ? "picked" : GROUP_PREFIX + group);
export const pickGroup = (field: string): string | undefined =>
  field.startsWith(GROUP_PREFIX) ? field.slice(GROUP_PREFIX.length) : undefined;

/** Both the sent view and the message read these without access to the source block. */
export function reviewPicks(fields: readonly (readonly [string, string])[]) {
  return fields.flatMap(([field, value]) => {
    const group = pickGroup(field);
    return (field === "picked" || group !== undefined) && value ? [{ group, value }] : [];
  });
}

/** The name an option answers with: its plain title, else its 1-based number. */
export const optionName = (option: { title?: string }, index: number): string =>
  option.title ? inlinePlain(option.title) : String(index + 1);

export function review(data: unknown): ReviewData {
  const raw = mappingOf(data);
  const entries = itemsOf(data, "items").map((entry) => entryOf(entry, "image", "item"));
  const pickMode = raw.pickMode;
  if (pickMode !== undefined && pickMode !== "grouped" && pickMode !== "multi")
    throw new FieldError(["pickMode"], "pickMode must be grouped or multi");
  const groupOf = (entry: Record<string, unknown>, index: number): string | undefined => {
    const path = Array.isArray(data) ? [index, "group"] : ["items", index, "group"];
    if (pickMode === "grouped") {
      // A scalar group reads as text, as `name` and `label` do: YAML reads an unquoted 2024 or yes as a number or a boolean.
      const group = typeof entry.group === "object" ? undefined : text(entry.group, "group");
      if (!group) throw new FieldError(path, `item ${index + 1} needs a non-empty group name`);
      return group;
    }
    if ("group" in entry) throw new FieldError(path, "group requires pickMode: grouped");
    return undefined;
  };
  const names = reviewNames(entries.map((entry) => text(entry.name, "name")));
  const items: ReviewItemData[] = entries.map((entry, index) => ({
    name: names[index] as string,
    group: groupOf(entry, index),
    label: text(entry.label, "label"),
    image: text(entry.image, "image"),
    page: text(entry.page, "page"),
    height: positiveNumber(entry.height, "height"),
    body: text(entry.body, "body"),
  }));
  return {
    title: text(raw.title, "title"),
    submit: text(raw.submit, "submit"),
    pick: recommended(raw.pick),
    pickMode,
    columns: positiveNumber(raw.columns, "columns"),
    items,
  };
}
