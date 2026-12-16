import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { encodeAnswer } from "../../src/core/index.ts";
import type { FormData, ReviewData } from "../../src/core/types.ts";
import { configure, resetConfiguration } from "../../src/elements/index.ts";
import {
  all,
  answers,
  check,
  cleanup,
  click,
  expectCspSafe,
  expectInert,
  key,
  mount,
  one,
  PROBE_TEXT,
  root,
  text,
  type,
} from "./helpers.ts";

afterEach(() => {
  cleanup();
  resetConfiguration();
});

const form: FormData = {
  title: "Decide",
  questions: [
    {
      name: "store",
      label: "Which store?",
      type: "single",
      required: true,
      other: true,
      hint: "Pick one",
      choices: [
        { value: "sqlite", label: "SQLite" },
        { value: "pg", label: "Postgres", note: "heavier", recommended: true },
      ],
    },
    {
      name: "extras",
      label: "Extras",
      type: "multi",
      required: false,
      other: "Anything else",
      choices: [
        { value: "ttl", label: "TTL" },
        { value: "wal", label: "WAL" },
      ],
    },
    { name: "why", label: "Why?", type: "text", required: false, other: false, choices: [] },
  ],
};

const radios = (el: Element) => all<HTMLInputElement>(el, 'input[type="radio"]');
const boxes = (el: Element) => all<HTMLInputElement>(el, 'input[type="checkbox"]');

describe("pbs-form", () => {
  test("renders title, labelled questions, a required mark, hints, choices, notes, and the other box", () => {
    const el = mount("pbs-form", form);
    expect(one(el, '[part="title"]').textContent).toBe("Decide");
    expect(all(el, '[part="question"]').length).toBe(3);
    expect(all(el, 'legend [part="requirement"]').map((label) => label.textContent)).toEqual([
      "Single choice · required",
      "Multiple choice · optional",
      "Text · optional",
    ]);
    expect(one(el, '[part="submit"]').textContent).toBe("Send all answers");
    expect(one(el, '[part="hint"]').textContent).toBe("Pick one");
    expect(one(el, '[part="badge"]').textContent).toBe("Recommended");
    expect(all<HTMLInputElement>(el, '[part="other"]').map((box) => box.placeholder)).toEqual([
      "Other (type your own)",
      "Anything else",
    ]);
    // The third question has no other box (other: false); its textarea is labelled by the legend.
    const area = one(el, "textarea");
    expect(root(el).getElementById(area.getAttribute("aria-labelledby") as string)?.textContent).toContain("Why?");
    expectCspSafe(el);
  });

  test("native cards are editable drafts, independent of recommendations, until the host accepts", () => {
    const el = mount(
      "pbs-form",
      { ...form, questions: form.questions.map((q) => ({ ...q, required: true })) },
      { lang: "zh-TW" },
    );
    expect(text(el)).toContain("單選 · 必填");
    expect(text(el)).toContain("可複選 · 至少一項");
    expect(text(el)).toContain("文字 · 必填");
    expect(one(el, '[part="submit"]').textContent).toBe("送出全部答案");
    const progress = () => one(el, '[part="progress"]').textContent;
    expect(progress()).toBe("必填題已填 0 / 3");
    expect(radios(el).some((input) => input.checked)).toBe(false);
    const got = answers();
    try {
      one(el, "label .note").click();
      expect(radios(el)[1]?.checked).toBe(true);
      one(el, 'label[part="choice"]').click();
      expect(radios(el).map((input) => input.checked)).toEqual([true, false, false]);
      expect(progress()).toBe("必填題已填 1 / 3");
      check(boxes(el)[0] as HTMLInputElement);
      check(boxes(el)[1] as HTMLInputElement);
      expect(progress()).toBe("必填題已填 2 / 3");
      type(one(el, "textarea"), "  ");
      type(one(el, '[part="note"]'), "why");
      expect(progress()).toBe("必填題已填 2 / 3");
      type(one(el, "textarea"), "ok");
      el.density = "compact";
      el.scheme = "dark";
      expect(progress()).toBe("必填題已填 3 / 3");
      expect(got.details).toEqual([]);
      got.cancel = true;
      click(one(el, '[part="submit"]'));
      expect(one(el, '[part="status"]').textContent).toBe("");
      expect(got.details[0]?.fields).toEqual([
        ["form", "Decide"],
        ["store", "sqlite"],
        ["extras", "ttl, wal"],
        ["why", "ok"],
        ["pi-note", "why"],
      ]);
      got.cancel = false;
      check(boxes(el)[0] as HTMLInputElement, false);
      click(one(el, '[part="submit"]'));
      expect(got.details[1]?.fields[2]).toEqual(["extras", "wal"]);
      el.answered = got.details[1]?.fields;
      expect(root(el).querySelector("input, textarea, button")).toBeNull();
    } finally {
      got.stop();
    }
  });

  test("progress uses the same trimmed Other value as validation and clears stale errors on correction", () => {
    const el = mount("pbs-form", form);
    const other = one<HTMLInputElement>(el, '[part="other"]');
    type(other, "  ");
    click(one(el, '[part="submit"]'));
    expect(root(el).activeElement === other).toBe(true);
    expect(one(el, '[part="progress"]').textContent).toBe("Required: 0 of 1 answered");
    type(other, "custom");
    expect(one(el, '[part="error"]').textContent).toBe("");
    expect(one(el, '[part="question"]').hasAttribute("aria-invalid")).toBe(false);
    expect(one(el, '[part="progress"]').textContent).toBe("Required: 1 of 1 answered");
    type(other, "");
    expect(one(el, '[part="progress"]').textContent).toBe("Required: 0 of 1 answered");
  });

  test("an all-optional form counts answered questions and honours overrides", () => {
    const el = mount("pbs-form", { ...form, questions: form.questions.slice(1), submit: "Go" });
    type(one(el, "textarea"), "ok");
    expect(one(el, '[part="progress"]').textContent).toBe("1 of 2 answered");
    configure({ strings: { en: { formProgress: "{done}/{total}" } } });
    expect(one(el, '[part="progress"]').textContent).toBe("1/2");
    expect(one(el, '[part="submit"]').textContent).toBe("Go");
  });

  test("submits single, multi, other, and text answers as the Answer, which encodes as the agent reads it", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    el.ref = { block: 1 };
    check(radios(el)[1] as HTMLInputElement);
    check(boxes(el)[0] as HTMLInputElement);
    type(all<HTMLInputElement>(el, '[part="other"]')[1] as HTMLInputElement, "retries");
    type(one<HTMLTextAreaElement>(el, "textarea"), "  latency  ");
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details).toEqual([
      {
        kind: "form",
        title: "Decide",
        fields: [
          ["form", "Decide"],
          ["store", "pg"],
          ["extras", "ttl, retries"],
          ["why", "latency"],
        ],
        ref: { block: 1 },
      },
    ]);
    expect(encodeAnswer(got.details[0] as never)).toBe(
      "User submitted a form in the HTML review pane:\n- form: Decide\n- store: pg\n- extras: ttl, retries\n- why: latency",
    );
    expect(one(el, '[part="status"]').textContent).toBe("Sent.");
  });

  test("typing in the single question's other box replaces the ticked choice, and a ticked choice drops the other", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    check(radios(el)[0] as HTMLInputElement);
    type(all<HTMLInputElement>(el, '[part="other"]')[0] as HTMLInputElement, "Redis");
    expect(radios(el).map((radio) => radio.checked)).toEqual([false, false, true]);
    click(one(el, '[part="submit"]'));
    check(radios(el)[1] as HTMLInputElement);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details.map((answer) => answer.fields[1])).toEqual([
      ["store", "Redis"],
      ["store", "pg"],
    ]);
  });

  test("unanswered questions go back as (no answer)", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    check(radios(el)[0] as HTMLInputElement);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details[0]?.fields).toEqual([
      ["form", "Decide"],
      ["store", "sqlite"],
      ["extras", "(no answer)"],
      ["why", "(no answer)"],
    ]);
  });

  test("a missing required answer blocks the send, names the question, marks it invalid, and focuses it", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    click(one(el, '[part="submit"]'));
    expect(got.details).toEqual([]);
    expect(one(el, '[part="error"]').textContent).toBe("Not answered yet: Which store?");
    expect(one(el, '[part="question"]').getAttribute("aria-invalid")).toBe("true");
    expect(root(el).activeElement).toBe(radios(el)[0] as HTMLInputElement);
    check(radios(el)[0] as HTMLInputElement);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details.length).toBe(1);
    expect(one(el, '[part="error"]').textContent).toBe("");
    expect(one(el, '[part="question"]').getAttribute("aria-invalid")).toBeNull();
  });

  test("a multi question sends nothing on a tick, only on Send, and then carries every chosen value", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    check(radios(el)[0] as HTMLInputElement);
    check(boxes(el)[0] as HTMLInputElement);
    check(boxes(el)[1] as HTMLInputElement);
    expect(got.details).toEqual([]);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details.length).toBe(1);
    expect(encodeAnswer(got.details[0] as never)).toContain("- extras: ttl, wal");
  });

  test("a required multi question with nothing chosen is refused at that question", () => {
    const got = answers();
    const el = mount("pbs-form", {
      questions: [
        {
          name: "extras",
          label: "Extras",
          type: "multi",
          required: true,
          other: false,
          choices: [{ value: "ttl", label: "TTL" }],
        },
      ],
    } satisfies FormData);
    click(one(el, '[part="submit"]'));
    expect(got.details).toEqual([]);
    expect(one(el, '[part="error"]').textContent).toBe("Not answered yet: Extras");
    expect(one(el, '[part="question"]').getAttribute("aria-invalid")).toBe("true");
    check(boxes(el)[0] as HTMLInputElement);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details.length).toBe(1);
  });

  test.each(["radio", "checkbox", "text"])("Enter in a focused %s keeps the draft editable", (kind) => {
    const el = mount("pbs-form", form);
    check(radios(el)[0] as HTMLInputElement);
    const input = one<HTMLInputElement>(el, `input[type="${kind}"]`);
    if (kind === "text") type(input, "Redis");
    input.focus();
    const got = answers();
    try {
      // happy-dom does not run Enter's default action: activate the default button, or submit without one.
      if (!key(input, "Enter").defaultPrevented) {
        const button = root(el).querySelector<HTMLButtonElement>('button[type="submit"]');
        if (button) button.click();
        else input.form?.requestSubmit();
      }
      expect(got.details).toEqual([]);
      expect(root(el).activeElement).toBe(input);
      expect(key(input, " ").defaultPrevented).toBe(false);
      key(input, "Enter", { ctrlKey: true });
      key(input, "Enter", { metaKey: true });
      const send = one(el, '[part="submit"]');
      expect(key(send, "Enter").defaultPrevented).toBe(false);
      send.click();
      const value = kind === "text" ? "Redis" : "sqlite";
      expect(got.details.map((answer) => answer.fields[1]?.[1])).toEqual([value, value, value]);
    } finally {
      got.stop();
    }
  });

  test("IME confirmation in Other neither hijacks composition nor sends the form", () => {
    const el = mount("pbs-form", { ...form, questions: form.questions.slice(0, 1) });
    const input = one<HTMLInputElement>(el, '[part="other"]');
    input.focus();
    type(input, "資料庫");
    const got = answers();
    try {
      expect(key(input, "Enter", { isComposing: true }).defaultPrevented).toBe(false);
      expect(key(input, "Enter", { isComposing: true, ctrlKey: true }).defaultPrevented).toBe(false);
      expect(key(input, "Enter", { keyCode: 229, metaKey: true }).defaultPrevented).toBe(false);
      input.form?.requestSubmit();
      expect(got.details).toEqual([]);
      click(one(el, '[part="submit"]'));
      expect(got.details[0]?.fields[1]).toEqual(["store", "資料庫"]);
    } finally {
      got.stop();
    }
  });

  test("Ctrl+Enter in a text box submits; a plain Enter does not", () => {
    const got = answers();
    const el = mount("pbs-form", { ...form, questions: [form.questions[2] as FormData["questions"][number]] });
    const area = one<HTMLTextAreaElement>(el, "textarea");
    type(area, "hi");
    expect(key(area, "Enter").defaultPrevented).toBe(false);
    expect(key(one(el, '[part="note"]'), "Enter").defaultPrevented).toBe(false);
    expect(got.details).toEqual([]);
    key(area, "Enter", { ctrlKey: true });
    key(area, "Enter", { metaKey: true });
    got.stop();
    expect(got.details.map((answer) => answer.fields[1])).toEqual([
      ["why", "hi"],
      ["why", "hi"],
    ]);
  });

  test("focus stays on the send button after a submit, and what was typed survives a density redraw", () => {
    const el = mount("pbs-form", form);
    check(radios(el)[0] as HTMLInputElement);
    type(one<HTMLTextAreaElement>(el, "textarea"), "draft");
    const button = one(el, '[part="submit"]');
    button.focus();
    click(button);
    expect(root(el).activeElement).toBe(button);
    el.setAttribute("density", "compact");
    expect(one<HTMLTextAreaElement>(el, "textarea").value).toBe("draft");
    expect(radios(el)[0]?.checked).toBe(true);
  });

  test("answered locks it and shows the labelled values that were sent", () => {
    const got = answers();
    const el = mount("pbs-form", form);
    el.answered = [
      ["form", "Decide"],
      ["store", "pg"],
      ["why", "latency"],
    ];
    expect(root(el).querySelector("input, textarea, button")).toBeNull();
    expect(all(el, "dt").map((dt) => dt.textContent)).toEqual(["Which store?", "Why?"]);
    expect(all(el, "dd").map((dd) => dd.textContent)).toEqual(["pg", "latency"]);
    expect(text(el)).toContain("Sent");
    got.stop();
    expect(got.details).toEqual([]);
  });

  test("the probe renders as text in every text field", () => {
    const el = mount<FormData>("pbs-form", {
      title: PROBE_TEXT,
      submit: PROBE_TEXT,
      questions: [
        {
          name: PROBE_TEXT,
          label: PROBE_TEXT,
          type: "single",
          required: true,
          other: PROBE_TEXT,
          hint: PROBE_TEXT,
          choices: [{ value: PROBE_TEXT, label: PROBE_TEXT, note: PROBE_TEXT, recommended: PROBE_TEXT }],
        },
      ],
    });
    expectInert(el);
    expect(one(el, '[part="submit"]').textContent).toContain("<img");
  });
});

const review: ReviewData = {
  title: "Landing page",
  pick: true,
  columns: 2,
  items: [
    { name: "A", label: "dark", image: "https://example.com/a.png" },
    { name: "B", body: "Light variant", page: "proto/b.html", height: 300 },
    { name: "C", image: "file:abc123" },
  ],
};

describe("pbs-review", () => {
  test("renders items with names, a pick radio each, a comment box each, and the column count", () => {
    const el = mount("pbs-review", review);
    expect(one(el, '[part="items"]').getAttribute("data-columns")).toBe("2");
    expect(all(el, '[part="item-title"]').map((title) => title.textContent)).toEqual(["A (dark)", "B", "C"]);
    expect(all(el, '[part="pick"]').length).toBe(3);
    expect(all(el, '[part="comment"]').length).toBe(3);
    expectCspSafe(el);
  });

  test("an image shows only through the host's imageUrl; unresolved references and page frames show a note", () => {
    const el = mount("pbs-review", review);
    // Default hook: http(s) URLs pass, anything else does not.
    expect(all<HTMLImageElement>(el, "img").map((img) => img.getAttribute("src"))).toEqual([
      "https://example.com/a.png",
    ]);
    expect(all(el, '[part="unavailable"]').map((note) => note.textContent)).toEqual([
      "Image not available: file:abc123",
    ]);
    expect(root(el).querySelector("iframe")).toBeNull();
    expect(text(el)).toContain("proto/b.html");
    // happy-dom reports that it will not load the frame's page; that is not what this test is about.
    const quiet = spyOn(console, "error").mockImplementation(() => {});
    configure({
      imageUrl: (ref) => (ref.startsWith("file:") ? `/files/${ref.slice(5)}` : undefined),
      pageUrl: (ref) => `/pages/${ref}`,
    });
    expect(all<HTMLImageElement>(el, "img").map((img) => img.getAttribute("src"))).toEqual(["/files/abc123"]);
    const frame = one<HTMLIFrameElement>(el, "iframe");
    expect(frame.getAttribute("src")).toBe("/pages/proto/b.html");
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("height")).toBe("300");
    quiet.mockRestore();
  });

  test("an image that fails to load becomes a note", () => {
    const el = mount("pbs-review", { items: [{ name: "A", image: "https://example.com/a.png" }] });
    one(el, "img").dispatchEvent(new Event("error"));
    expect(root(el).querySelector("img")).toBeNull();
    expect(text(el)).toContain("Image not available");
  });

  test("enlarge opens a labelled modal dialog that closes on its button", () => {
    const el = mount("pbs-review", review);
    click(one(el, '[part="enlarge"]'));
    const dialog = one<HTMLDialogElement>(el, "dialog");
    expect(dialog.getAttribute("aria-label")).toBe("A (dark)");
    expect(dialog.querySelector("img")?.getAttribute("src")).toBe("https://example.com/a.png");
    expect(one(el, '[part="previous"]').hidden).toBe(true);
    click(one(el, '[part="close"]'));
    expect(root(el).querySelector("dialog")).toBeNull();
  });

  const gallery: ReviewData = {
    items: [
      { name: "A", image: "https://example.com/a.png" },
      { name: "B", page: "proto/b.html" },
      { name: "C", image: "https://example.com/c.png" },
      { name: "D", image: "https://example.com/d.png" },
    ],
  };
  const shownSrc = (el: Element) => one<HTMLDialogElement>(el, "dialog").querySelector("img")?.getAttribute("src");

  test("the lightbox steps through the pictures with Previous, Next, and the arrow keys, wrapping at the ends", () => {
    const el = mount("pbs-review", gallery);
    click(all(el, '[part="enlarge"]')[1] as HTMLElement);
    expect(shownSrc(el)).toBe("https://example.com/c.png");
    expect(one(el, '[part="position"]').textContent).toBe("2 of 3");
    click(one(el, '[part="next"]'));
    expect(shownSrc(el)).toBe("https://example.com/d.png");
    expect(one(el, "dialog").getAttribute("aria-label")).toBe("D");
    click(one(el, '[part="next"]'));
    expect(shownSrc(el)).toBe("https://example.com/a.png");
    click(one(el, '[part="previous"]'));
    expect(shownSrc(el)).toBe("https://example.com/d.png");
    const key = (target: Element, name: string) =>
      target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, composed: true }));
    key(one(el, '[part="next"]'), "ArrowLeft");
    expect(shownSrc(el)).toBe("https://example.com/c.png");
    // Arrow keys inside the comment box move the caret, not the picture.
    key(one(el, '[part="lightbox-comment"]'), "ArrowRight");
    expect(shownSrc(el)).toBe("https://example.com/c.png");
  });

  test("the lightbox's comment box is the shown item's box, both ways, and its text is sent", () => {
    const got = answers();
    const el = mount("pbs-review", gallery);
    const boxes = all<HTMLTextAreaElement>(el, '[part="comment"]');
    type(boxes[2] as HTMLTextAreaElement, "C before");
    click(all(el, '[part="enlarge"]')[0] as HTMLElement);
    const note = one<HTMLTextAreaElement>(el, '[part="lightbox-comment"]');
    expect(note.value).toBe("");
    type(note, "A in the lightbox");
    expect((boxes[0] as HTMLTextAreaElement).value).toBe("A in the lightbox");
    click(one(el, '[part="next"]'));
    expect(note.value).toBe("C before");
    expect(note.getAttribute("aria-label")).toBe("C: Feedback (leave blank for none)");
    type(note, "C after");
    click(one(el, '[part="close"]'));
    expect((boxes[2] as HTMLTextAreaElement).value).toBe("C after");
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details[0]?.fields).toEqual([
      ["title", "Review"],
      ["item", "A"],
      ["comment", "A in the lightbox"],
      ["item", "C"],
      ["comment", "C after"],
      ["silent", "B, D"],
    ]);
  });

  test("a picture that fails to load drops out of the lightbox", () => {
    const el = mount("pbs-review", gallery);
    (all(el, "img")[1] as HTMLElement).dispatchEvent(new Event("error"));
    click(all(el, '[part="enlarge"]')[0] as HTMLElement);
    expect(one(el, '[part="position"]').textContent).toBe("1 of 2");
    click(one(el, '[part="next"]'));
    expect(shownSrc(el)).toBe("https://example.com/d.png");
  });

  test("sends the pick, each comment, and the items left blank as the review Answer", () => {
    const got = answers();
    const el = mount("pbs-review", review);
    check(all<HTMLInputElement>(el, 'input[type="radio"]')[0] as HTMLInputElement);
    type(all<HTMLTextAreaElement>(el, "textarea")[0] as HTMLTextAreaElement, "text too small\nbuttons crowded");
    type(all<HTMLTextAreaElement>(el, "textarea")[1] as HTMLTextAreaElement, "  ");
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details).toEqual([
      {
        kind: "review",
        title: "Landing page",
        fields: [
          ["title", "Landing page"],
          ["picked", "A (dark)"],
          ["item", "A (dark)"],
          ["comment", "text too small\nbuttons crowded"],
          ["silent", "B, C"],
        ],
      },
    ]);
    expect(encodeAnswer(got.details[0] as never)).toBe(
      'User reviewed "Landing page":\nPicked: A (dark)\n- A (dark): text too small\n  buttons crowded\nNo feedback on: B, C',
    );
  });

  test("picking an item and typing a comment send nothing; only Send does", () => {
    const got = answers();
    const el = mount("pbs-review", review);
    check(all<HTMLInputElement>(el, 'input[type="radio"]')[1] as HTMLInputElement);
    type(all<HTMLTextAreaElement>(el, "textarea")[0] as HTMLTextAreaElement, "hi");
    expect(got.details).toEqual([]);
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details.length).toBe(1);
  });

  test("a review with every box blank is still an answer; a title-less one is called Review", () => {
    const got = answers();
    const el = mount("pbs-review", { items: [{ name: "A" }] });
    click(one(el, '[part="submit"]'));
    got.stop();
    expect(got.details[0]?.fields).toEqual([
      ["title", "Review"],
      ["silent", "A"],
    ]);
  });

  test("Ctrl+Enter in a comment box submits", () => {
    const got = answers();
    const el = mount("pbs-review", { items: [{ name: "A" }] });
    key(one(el, "textarea"), "Enter", { ctrlKey: true });
    got.stop();
    expect(got.details.length).toBe(1);
  });

  test("answered locks it and shows the pick, the comments, and who got none", () => {
    const el = mount("pbs-review", review);
    el.answered = [
      ["title", "Landing page"],
      ["picked", "A (dark)"],
      ["item", "A (dark)"],
      ["comment", "too small"],
      ["silent", "B, C"],
    ];
    expect(root(el).querySelector("textarea, button, input")).toBeNull();
    expect(all(el, "dt").map((dt) => dt.textContent)).toEqual(["Picked", "A (dark)", "No feedback"]);
    expect(all(el, "dd").map((dd) => dd.textContent)).toEqual(["A (dark)", "too small", "B, C"]);
  });

  test("the probe renders as text", () => {
    expectInert(
      mount<ReviewData>("pbs-review", {
        title: PROBE_TEXT,
        submit: PROBE_TEXT,
        pick: PROBE_TEXT,
        items: [{ name: PROBE_TEXT, label: PROBE_TEXT, body: PROBE_TEXT }],
      }),
    );
  });
});
