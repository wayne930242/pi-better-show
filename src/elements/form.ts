import { NOTE_FIELD } from "../core/blocks.ts";
import { inlinePlain } from "../core/inline.ts";
import type { FormData, QuestionData } from "../core/types.ts";
import { define, PbsElement } from "./base.ts";
import { controlCss, fieldOf, noteBox, noteField, sendingForm, sentBadge, submitRow } from "./controls.ts";
import { type Child, h, inlineNodes, uid } from "./dom.ts";

/** What the agent reads for a question left empty; kept in English whatever the element's language, as pi-herdr-doc-review did. */
const NO_ANSWER = "(no answer)";

interface Entry {
  /** Values of the ticked choices. */
  picks: string[];
  /** Whether the "other" control is on, and what was typed in its box. */
  otherOn: boolean;
  other: string;
  /** A text question's answer. */
  text: string;
}

const emptyEntry = (): Entry => ({ picks: [], otherOn: false, other: "", text: "" });

const otherLabel = (question: QuestionData, fallback: string): string | undefined =>
  question.other === false ? undefined : question.other === true ? fallback : question.other;

/** The question's answer as the agent reads it: ticked values and the typed "other", joined; "" when unanswered. */
function answerOf(question: QuestionData, entry: Entry): string {
  if (question.type === "text") return entry.text.trim();
  const other = entry.otherOn ? entry.other.trim() : "";
  return [...entry.picks, other].filter(Boolean).join(", ");
}

export class PbsForm extends PbsElement<FormData> {
  static override css = controlCss;
  #entries: Entry[] | undefined;
  #note = "";

  protected override reset(): void {
    this.#entries = undefined;
    this.#note = "";
  }

  protected view(data: FormData): Node {
    this.#entries ??= data.questions.map(emptyEntry);
    const entries = this.#entries;
    const title = data.title && h("div", { part: "title", class: "title" }, inlineNodes(data.title));
    if (this.answered) return this.sentView(data, title);

    const questions = data.questions.map((question, index) => {
      const entry = entries[index] as Entry;
      return { question, entry, group: this.question(question, entry), answer: () => answerOf(question, entry) };
    });
    const required = questions.filter(({ question }) => question.required);
    const tracked = required.length ? required : questions;
    const error = h("p", { part: "error", class: "error", role: "alert" });
    const progress = h("span", { part: "progress", class: "status progress", "aria-live": "polite" });
    const { row, button, status } = submitRow(
      data.submit ? inlinePlain(data.submit) : this.t(questions.length > 1 ? "sendAll" : "send"),
    );
    row.prepend(progress);

    const validate = () => {
      const missing = required.filter(({ answer }) => !answer());
      for (const item of required) {
        if (missing.includes(item)) item.group.setAttribute("aria-invalid", "true");
        else item.group.removeAttribute("aria-invalid");
      }
      const message = missing.length
        ? this.t("unanswered") + missing.map(({ question }) => inlinePlain(question.label ?? question.name)).join(", ")
        : "";
      if (error.textContent !== message) error.textContent = message;
      return missing[0];
    };
    const update = () => {
      status.textContent = "";
      const count = this.t(required.length ? "requiredProgress" : "formProgress", {
        done: tracked.filter(({ answer }) => answer()).length,
        total: tracked.length,
      });
      if (progress.textContent !== count) progress.textContent = count;
      if (error.textContent) validate();
    };
    update();

    const send = () => {
      status.textContent = "";
      const missing = validate();
      if (missing) {
        missing.group.querySelector<HTMLElement>(missing.entry.otherOn ? ".other" : "input, textarea")?.focus();
        return;
      }
      const fields: [string, string][] = questions.map(({ question, answer }) => [
        question.name,
        answer() || NO_ANSWER,
      ]);
      fields.push(...noteField(this.#note));
      if (data.title) fields.unshift(["form", inlinePlain(data.title)]);
      const delivered = this.answer({
        kind: "form",
        ...(data.title ? { title: inlinePlain(data.title) } : {}),
        fields,
      });
      if (delivered) status.textContent = this.t("sent");
    };
    const form = sendingForm(
      { button, send },
      {
        part: "form",
        class: "panel form-panel questionnaire",
        ...(data.title ? { "aria-label": inlinePlain(data.title) } : {}),
      },
      title,
      questions.map(({ group }) => group),
      noteBox(`${this.t("otherComments")} · ${this.t("optional")}`, this.#note, (text) => {
        this.#note = text;
      }),
      error,
      row,
    );
    // Read the draft after each control's own listener, not on a radio's earlier input or a textarea's later blur.
    form.addEventListener("change", ({ target }) => {
      if (target instanceof HTMLInputElement && target.type !== "text") update();
    });
    form.addEventListener("input", ({ target }) => {
      if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type === "text"))
        update();
    });
    return form;
  }

  /** One question: a fieldset with its label, hint, and either choices (with a box for the user's own answer) or a text area. */
  private question(question: QuestionData, entry: Entry): HTMLElement {
    const labelId = uid("pbs-label");
    const hintId = uid("pbs-hint");
    const name = uid("pbs-q");
    const requirement = !question.required ? "optional" : question.type === "multi" ? "atLeastOne" : "required";
    const legend = h(
      "legend",
      { part: "label", class: "label", id: labelId },
      h(
        "span",
        { class: "prompt" },
        h("span", null, inlineNodes(question.label ?? question.name)),
        h("span", { part: "requirement", class: "requirement" }, `${this.t(question.type)} · ${this.t(requirement)}`),
      ),
    );
    const hint = question.hint && h("p", { part: "hint", class: "hint", id: hintId }, inlineNodes(question.hint));
    const body: Child[] = [];

    if (question.type === "text") {
      const box = h("textarea", {
        part: "textarea",
        required: question.required,
        "aria-labelledby": labelId,
        "aria-describedby": hint ? hintId : null,
        value: entry.text,
      });
      box.addEventListener("input", () => {
        entry.text = box.value;
      });
      body.push(box);
    } else {
      const kind = question.type === "multi" ? "checkbox" : "radio";
      const rows: HTMLElement[] = question.choices.map((choice) => {
        const control = h("input", {
          type: kind,
          required: question.required && question.type === "single",
          name,
          value: choice.value,
          checked: entry.picks.includes(choice.value),
        });
        control.addEventListener("change", () => {
          if (question.type === "single") {
            entry.picks = [choice.value];
            entry.otherOn = false;
          } else
            entry.picks = control.checked
              ? [...entry.picks, choice.value]
              : entry.picks.filter((pick) => pick !== choice.value);
        });
        return h(
          "label",
          { part: "choice", class: "check" },
          control,
          h(
            "span",
            { class: "text" },
            inlineNodes(choice.label),
            choice.recommended !== undefined &&
              h(
                "span",
                { part: "badge", class: "badge", "data-tone": "ok" },
                choice.recommended === true ? this.t("recommended") : choice.recommended,
              ),
            choice.note && h("span", { class: "note" }, inlineNodes(choice.note)),
          ),
        );
      });
      const label = otherLabel(question, this.t("other"));
      const other = label !== undefined && this.otherRow(question, entry, kind, name, label, rows);
      body.push(h("div", { part: "choices", class: "choices" }, h("div", { class: "cards" }, rows), other));
    }
    return h(
      "fieldset",
      { part: "question", class: "question", "aria-describedby": hint ? hintId : null },
      legend,
      hint,
      body,
    );
  }

  /** The row for the user's own answer: its control, and a box that turns the control on once it has text. */
  private otherRow(
    question: QuestionData,
    entry: Entry,
    kind: "radio" | "checkbox",
    name: string,
    label: string,
    siblings: HTMLElement[],
  ): HTMLElement {
    const control = h("input", {
      type: kind,
      name,
      class: "other-pick",
      "aria-label": label,
      checked: entry.otherOn,
      required: question.required && kind === "radio",
    });
    const box = h("input", {
      type: "text",
      part: "other",
      class: "other",
      placeholder: label,
      "aria-label": label,
      value: entry.other,
    });
    const single = question.type === "single";
    control.addEventListener("change", () => {
      entry.otherOn = control.checked;
      if (single && control.checked) entry.picks = [];
      if (control.checked) box.focus();
    });
    box.addEventListener("input", () => {
      entry.other = box.value;
      entry.otherOn = box.value !== "";
      control.checked = entry.otherOn;
      if (single && entry.otherOn) {
        entry.picks = [];
        for (const row of siblings) {
          const radio = row.querySelector<HTMLInputElement>("input");
          if (radio && radio !== control) radio.checked = false;
        }
      }
    });
    return h(
      "div",
      { part: "choice", class: "check custom" },
      h("label", null, control, h("span", { class: "sr" }, label)),
      box,
    );
  }

  /** The locked view: each question with the value that was sent. */
  private sentView(data: FormData, title: Child): Node {
    const sent = this.answered ?? [];
    const known = new Set(data.questions.map((question) => question.name));
    const rows: [string, string][] = [
      ...data.questions.flatMap((question): [string, string][] => {
        const value = fieldOf(sent, question.name);
        return value === undefined ? [] : [[inlinePlain(question.label ?? question.name), value]];
      }),
      ...sent
        .filter(([name]) => name !== "form" && !known.has(name))
        .map(([name, value]): [string, string] => [name === NOTE_FIELD ? this.t("otherComments") : name, value]),
    ];
    return h(
      "section",
      { part: "form", class: "panel form-panel" },
      h("div", { class: "sent-head" }, title, sentBadge(this.t("submitted"))),
      h(
        "dl",
        { part: "sent", class: "sent" },
        rows.map(([label, value]) => h("div", null, h("dt", null, label), h("dd", null, value))),
      ),
    );
  }
}

export function defineForm(): void {
  define("pbs-form", PbsForm);
}
