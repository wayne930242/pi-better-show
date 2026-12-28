import { describe, expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { BLOCK_KINDS } from "../../src/core/types.ts";
import { AUTO_OPEN_ENV } from "../../src/extension/index.ts";
import { DESCRIPTION } from "../../src/extension/tool.ts";
import { setup } from "./fixture.ts";

const SPEC = "docs/specs/2026-11-07-x/spec.md";
const FILES = {
  [SPEC]: "# Spec\n\nStatus: proposed\n",
  "docs/specs/2026-11-07-x/decision.md": "# D",
  "n.md": "one\ntwo\n",
};

describe("the show_doc tool", () => {
  test("help gives the authoring reference without opening a document", async () => {
    const t = setup({ files: FILES });
    const tool = t.tools[0] as unknown as {
      name: string;
      description: string;
      promptGuidelines?: string[];
      parameters: { properties: Record<string, unknown> };
      execute: (id: string, args: object) => Promise<{ content: { text: string }[] }>;
    };
    expect(tool.name).toBe("show_doc");
    expect(Object.keys(tool.parameters.properties).sort()).toEqual(["help", "paths", "reason", "view"]);
    const ref = fileURLToPath(new URL("../../src/extension/authoring.md", import.meta.url));
    expect((await tool.execute("help", { help: true })).content[0]?.text).toContain(await Bun.file(ref).text());
    await expect(tool.execute("bad", { paths: ["n.md"] })).rejects.toThrow(/paths.*reason.*help/);
    expect(t.opened).toHaveLength(0);
    expect(t.sent).toHaveLength(0);
  });

  test("the opening tool including its guidelines stays below 300 estimated tokens", () => {
    const {
      name: n,
      description: d,
      parameters: p,
      promptGuidelines,
    } = setup({ files: FILES }).tools[0] as unknown as {
      name: string;
      description: string;
      parameters: unknown;
      promptGuidelines?: string[];
    };
    expect(JSON.stringify({ n, d, p }).length + (promptGuidelines ?? []).join("\n").length).toBeLessThan(1200);
  });

  test("the short tool description keeps the views and points to syntax for every block kind", async () => {
    const ref = fileURLToPath(new URL("../../src/extension/authoring.md", import.meta.url));
    expect(DESCRIPTION).toContain(`HTML forms or React read ${ref}`);
    for (const word of ['view "page"', 'view "edit"', "PI_BETTER_SHOW_EDITOR", "help", "(no answer)"]) {
      expect(DESCRIPTION).toContain(word);
    }
    expect(DESCRIPTION).toMatch(/Markdown, HTML and React pages have a feedback panel/);
    expect(DESCRIPTION.replace(ref, "authoring.md")).not.toMatch(/herdr|nvim|chawan|terminal-browser/i);

    const doc = await Bun.file(ref).text();
    for (const word of ["cgi-bin:pi-answer", "pi-kit", "pbs-tree"]) expect(doc).toContain(word);
    for (const kind of BLOCK_KINDS) expect(doc).toContain(kind === "alert" ? "[!NOTE]" : `\`${kind}\``);
    expect(doc).toContain("`PbsBlock`");
    expect(doc).toContain("`.tsx`");
    for (const guidance of [doc, DESCRIPTION]) {
      expect(guidance).toMatch(/options`? sends immediately/);
      expect(guidance).toContain("same decision");
    }
  });

  test("returns at once with what it opened, and sends the agent nothing", async () => {
    const t = setup({ files: FILES });
    const tool = t.tools[0] as unknown as {
      execute: (...args: unknown[]) => Promise<{ content: { text: string }[]; details: { opened: string[] } }>;
    };
    const ctx = { cwd: t.root, hasUI: true, isIdle: () => true, ui: { notify: () => {} } };
    const result = await tool.execute(
      "call-1",
      { paths: ["n.md"], reason: "Read", view: "page" },
      undefined,
      undefined,
      ctx,
    );
    expect(result.details.opened).toEqual(["n.md"]);
    expect(result.content[0]?.text).toContain("returned without waiting for the user");
    expect(t.opened).toHaveLength(1);
    expect(t.sent).toHaveLength(0);
  });
});

describe("hooks", () => {
  const written = (t: ReturnType<typeof setup>, path: string, toolName = "write", isError = false) =>
    t.fire(
      "tool_result",
      { toolName, input: { path }, isError },
      { cwd: t.root, hasUI: true, isIdle: () => true, ui: { notify: () => {} } },
    );

  test("a proposed Mini SDD spec opens its phase files in the browser on its own, once", async () => {
    const t = setup({ files: FILES });
    await written(t, SPEC);
    expect(t.opened).toHaveLength(2);
    expect(lists(t)).toEqual(["decision.md", "spec.md"]);
    await written(t, SPEC);
    expect(t.opened).toHaveLength(2);
  });

  test("does not open anything when the write failed, there is no UI, or it is switched off", async () => {
    const t = setup({ files: FILES });
    await written(t, SPEC, "write", true);
    await t.fire(
      "tool_result",
      { toolName: "write", input: { path: SPEC }, isError: false },
      { cwd: t.root, hasUI: false },
    );
    expect(t.opened).toHaveLength(0);
    process.env[AUTO_OPEN_ENV] = "off";
    try {
      await written(t, SPEC);
    } finally {
      delete process.env[AUTO_OPEN_ENV];
    }
    expect(t.opened).toHaveLength(0);
    await written(t, "n.md");
    expect(t.opened).toHaveLength(0);
  });

  test("a failure to open is a warning, not an error in the agent's write", async () => {
    const t = setup({ files: FILES });
    const notices: [string, string][] = [];
    const ctx = {
      cwd: t.root,
      hasUI: true,
      isIdle: () => true,
      ui: { notify: (...args: [string, string]) => notices.push(args) },
    };
    // The spec's folder holds a file that cannot be read.
    await t.fire(
      "tool_result",
      { toolName: "write", input: { path: `${t.root}/docs/specs/2026-11-07-x/spec.md` }, isError: false },
      ctx,
    );
    expect(notices).toEqual([]);
  });

  /** What pi fires when a tool call begins to run: the call, then its execution. */
  const begin = async (t: ReturnType<typeof setup>, ctx: unknown, id: string, toolName: string, input: unknown) => {
    await t.fire("tool_call", { toolCallId: id, toolName, input }, ctx);
    await t.fire("tool_execution_start", { toolCallId: id, toolName, args: input }, ctx);
  };
  const end = async (t: ReturnType<typeof setup>, ctx: unknown, id: string, toolName: string, input: unknown) => {
    await t.fire("tool_execution_end", { toolCallId: id, toolName, isError: false }, ctx);
    await t.fire("tool_result", { toolCallId: id, toolName, input, isError: false }, ctx);
  };

  test("a running write or edit keeps the agent's own change out of the user's edits", async () => {
    const t = setup({ files: FILES, installed: ["code"] });
    await t.show.show(t.root, ["n.md"], "r");
    const ctx = { cwd: t.root, hasUI: true, isIdle: () => true, ui: { notify: () => {} } };
    await begin(t, ctx, "c1", "edit", { path: "n.md" });
    t.save("n.md", "one\ntwo\nagent\n");
    await end(t, ctx, "c1", "edit", { path: "n.md" });
    t.save("n.md", "one\ntwo\nagent\n");
    expect(await t.startRun()).toBeUndefined();
    t.save("n.md", "one\ntwo\nagent\nuser\n");
    expect(await t.startRun()).toBe("User edited n.md:\n```diff\n@@ -3,0 +4 @@\n+user\n```");
  });

  test("a user's save waiting when the agent edits the file goes out before the edit, once", async () => {
    const t = setup({ files: FILES, installed: ["code"] });
    await t.show.show(t.root, ["n.md"], "r");
    t.state.idle = false;
    const ctx = { cwd: t.root, hasUI: true, isIdle: () => false, ui: { notify: () => {} } };
    t.save("n.md", "one\ntwo\nuser\n");
    await begin(t, ctx, "c1", "edit", { path: "n.md" });
    expect(t.sent.map((sent) => [sent.message.content, sent.options])).toEqual([
      ["User edited n.md:\n```diff\n@@ -2,0 +3 @@\n+user\n```", { deliverAs: "steer" }],
    ]);
    t.save("n.md", "one\ntwo\nuser\nagent\n");
    await end(t, ctx, "c1", "edit", { path: "n.md" });
    t.settle();
    expect(await t.startRun()).toBeUndefined();
    expect(t.sent).toHaveLength(1);
  });

  test("a tool call that never ends does not silence the saves that follow", async () => {
    const t = setup({ files: FILES, installed: ["code"] });
    await t.show.show(t.root, ["n.md"], "r");
    const ctx = { cwd: t.root, hasUI: true, isIdle: () => true, ui: { notify: () => {} } };
    // Blocked by another extension: the call was announced and never ran.
    await t.fire("tool_call", { toolCallId: "b1", toolName: "bash", input: { command: "x" } }, ctx);
    await t.fire("tool_call", { toolCallId: "b2", toolName: "edit", input: { path: "n.md" } }, ctx);
    t.save("n.md", "one\ntwo\nfirst\n");
    expect(await t.startRun()).toContain("+first");
    // Started and aborted: no result arrives, and the turn's end releases it.
    await begin(t, ctx, "b3", "bash", { command: "sleep 100" });
    await begin(t, ctx, "b4", "edit", { path: "n.md" });
    await t.fire("agent_end", {}, ctx);
    t.save("n.md", "one\ntwo\nfirst\nsecond\n");
    const next = await t.startRun();
    expect(next).toContain("+second");
    expect(next).not.toContain("+first");
  });

  test("a save while a shell command runs is reported with the next run, labeled as possibly including the command's own changes", async () => {
    const t = setup({ files: FILES, installed: ["code"] });
    await t.show.show(t.root, ["n.md"], "r");
    const ctx = { cwd: t.root, hasUI: true, isIdle: () => true, ui: { notify: () => {} } };
    await begin(t, ctx, "s1", "bash", { command: "make" });
    t.save("n.md", "one\ntwo\nuser\n");
    await end(t, ctx, "s1", "bash", { command: "make" });
    t.save("n.md", "one\ntwo\nuser\nmore\n");
    // The window and the save after it make one report, not two.
    const report = await t.startRun();
    expect(report).toContain("n.md changed while a shell command ran");
    expect(report).toContain("may include the command's own changes");
    expect(report).toContain("+user\n+more");
    expect(report?.match(/```diff/g)).toHaveLength(1);
    // The same content is not reported twice, and a shell command that left the file alone reports nothing.
    t.save("n.md", "one\ntwo\nuser\nmore\n");
    await begin(t, ctx, "s2", "bash", { command: "ls" });
    await end(t, ctx, "s2", "bash", { command: "ls" });
    expect(await t.startRun()).toBeUndefined();
    expect(t.sent).toHaveLength(0);
  });

  test("a run that starts without a prompt still gets the waiting edits once the saves settle", async () => {
    const t = setup({ files: FILES, installed: ["code"] });
    await t.show.show(t.root, ["n.md"], "r");
    t.save("n.md", "one\ntwo\nqueued\n");
    t.state.idle = false;
    await t.fire("agent_start", {}, {});
    t.settle();
    expect(t.sent.map((sent) => [sent.message.content, sent.options])).toEqual([
      ["User edited n.md:\n```diff\n@@ -2,0 +3 @@\n+queued\n```", { deliverAs: "steer" }],
    ]);
  });

  test("the session end empties the list and ends the page server", async () => {
    const t = setup({ files: FILES });
    await t.show.show(t.root, ["n.md"], "r", "page");
    await t.fire("session_shutdown", {}, {});
    expect(lists(t)).toEqual([]);
    expect(t.show.server).toBeUndefined();
  });
});

function lists(t: ReturnType<typeof setup>): string[] {
  return [...t.show.docs.values()].map((doc) => doc.display.split("/").pop() as string);
}
