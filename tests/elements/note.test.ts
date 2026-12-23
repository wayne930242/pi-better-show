import { afterEach, describe, expect, test } from "bun:test";
import { encodeAnswer } from "../../src/core/index.ts";
import type { ChecklistData, FormData, OptionsData, ReviewData } from "../../src/core/types.ts";
import { answers, cleanup, click, mount, one, type } from "./helpers.ts";

afterEach(cleanup);

const form: FormData = {
  questions: [{ name: "why", type: "text", required: false, other: false, choices: [] }],
};
const review: ReviewData = { items: [{ name: "A" }, { name: "B" }] };
const checklist: ChecklistData = { items: [{ name: "a", label: "A", checked: false }] };
const options: OptionsData = { options: [{ title: "A", pros: [], cons: [] }] };

const NOTE = '[part="note"]';

describe("the other-comments box", () => {
  test("form: the typed text goes out as the note field, in English or Traditional Chinese", () => {
    const el = mount("pbs-form", form);
    expect(one(el, '[part="note-field"]').textContent).toContain("Other comments");
    const seen = answers();
    type(one(el, NOTE), "  one more thing ");
    click(one(el, '[part="submit"]'));
    expect(seen.details[0]?.fields).toContainEqual(["pi-note", "one more thing"]);
    expect(encodeAnswer(seen.details[0] as never)).toContain("Other comments: one more thing");
    seen.stop();
    const zh = mount("pbs-form", form, { lang: "zh-Hant" });
    expect(one(zh, '[part="note-field"]').textContent).toContain("其他意見");
  });

  test("form: a blank box sends no note field", () => {
    const el = mount("pbs-form", form);
    const seen = answers();
    click(one(el, '[part="submit"]'));
    expect(seen.details[0]?.fields.some(([name]) => name === "pi-note")).toBe(false);
    seen.stop();
  });

  test("review and checklist carry the note", () => {
    const seen = answers();
    const r = mount("pbs-review", review);
    type(one(r, NOTE), "overall fine");
    click(one(r, '[part="submit"]'));
    const c = mount("pbs-checklist", checklist);
    type(one(c, NOTE), "check later");
    click(one(c, '[part="submit"]'));
    expect(seen.details[0]?.fields).toContainEqual(["pi-note", "overall fine"]);
    expect(seen.details[1]?.fields).toContainEqual(["pi-note", "check later"]);
    seen.stop();
  });

  test("options: the box is read when an option is picked", () => {
    const seen = answers();
    const el = mount("pbs-options", options);
    type(one(el, NOTE), "but cheaper");
    click(one(el, '[part="pick"]'));
    expect(seen.details[0]?.fields).toEqual([
      ["picked", "A"],
      ["pi-note", "but cheaper"],
    ]);
    seen.stop();
  });

  test("options: comments go out without a pick, once, and lock the block", () => {
    const seen = answers();
    const el = mount("pbs-options", options);
    const send = one<HTMLButtonElement>(el, '[part="send-note"]');
    expect(send.disabled).toBe(true);
    type(one(el, NOTE), "  ");
    expect(send.disabled).toBe(true);
    type(one(el, NOTE), "neither; try Redis");
    expect(send.disabled).toBe(false);
    click(send);
    click(one(el, '[part="pick"]'));
    seen.stop();
    expect(seen.details.map((answer) => answer.fields)).toEqual([[["pi-note", "neither; try Redis"]]]);
    expect(encodeAnswer(seen.details[0] as never)).toBe(
      "User picked none of the options.\n\nOther comments: neither; try Redis",
    );
    expect(one(el, '[part="sent-note"]').textContent).toContain("neither; try Redis");
    expect(el.shadowRoot?.querySelector("[data-selected]")).toBeNull();
    // The host could not deliver it: the block opens again with the words still there.
    el.answered = undefined;
    expect(one<HTMLTextAreaElement>(el, NOTE).value).toBe("neither; try Redis");
  });

  test("a locked element shows the note that was sent", () => {
    const el = mount("pbs-review", review);
    el.answered = [
      ["title", "R"],
      ["pi-note", "sent words"],
    ];
    expect(el.shadowRoot?.textContent).toContain("Other comments");
    expect(el.shadowRoot?.textContent).toContain("sent words");
  });
});

describe("the note box in locked and unlocked views", () => {
  test("options: the box sits above the options", () => {
    const el = mount("pbs-options", options);
    const box = one(el, '[part="note-field"]');
    const grid = one(el, '[part="grid"]');
    expect(box.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("locked options, checklist and form show the sent note", () => {
    const o = mount("pbs-options", options);
    o.answered = [
      ["picked", "A"],
      ["pi-note", "o words"],
    ];
    expect(o.shadowRoot?.textContent).toContain("o words");
    const c = mount("pbs-checklist", checklist);
    c.answered = [
      ["a", "checked"],
      ["pi-note", "c words"],
    ];
    expect(c.shadowRoot?.textContent).toContain("c words");
    const f = mount("pbs-form", form);
    f.answered = [
      ["why", "x"],
      ["pi-note", "f words"],
    ];
    expect(f.shadowRoot?.textContent).toContain("f words");
  });

  test("locked without a note shows no other-comments line", () => {
    const c = mount("pbs-checklist", checklist);
    c.answered = [["a", "checked"]];
    expect(c.shadowRoot?.textContent).not.toContain("Other comments");
    const o = mount("pbs-options", options);
    o.answered = [["picked", "A"]];
    expect(o.shadowRoot?.textContent).not.toContain("Other comments");
  });
});
