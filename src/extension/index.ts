/**
 * `show_doc`: the pi extension of pi-better-show. It opens documents in the user's default browser (rendered
 * Markdown with interactive blocks, or an agent's HTML and TSX page in a sandboxed frame) or in their editor, and
 * carries what the user does there (answers, passage comments, saved edits) back to the agent as messages.
 * Other viewers read the same documents through pi's event bus, contract version 2 (`./contract.ts`).
 */

import { basename, isAbsolute, resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  ANSWER_EVENT,
  type BetterShow,
  createBetterShow,
  type Deps,
  DOCUMENTS_REQUEST_EVENT,
  defaultDeps,
  READER_EVENT,
  VIEWER_EVENT,
} from "./controller.ts";
import { showDocTool } from "./tool.ts";

export * from "./contract.ts";
export { createBetterShow, createPageServer, type Deps, defaultDeps } from "./controller.ts";

/** Set to `off` to stop a proposed Mini SDD spec from opening on its own. */
export const AUTO_OPEN_ENV = "PI_BETTER_SHOW_AUTO_OPEN";

/** Registers the tool, hooks, and bus listeners on `pi`, and returns the controller they drive. */
export function install(pi: ExtensionAPI, deps: Deps = defaultDeps()): BetterShow {
  const show = createBetterShow(pi, deps);

  pi.registerTool(showDocTool(show));
  pi.on("session_start", (_event, ctx) => show.setContext(ctx));

  const pathOf = (cwd: string, input: unknown): string | undefined => {
    const path = (input as { path?: unknown } | undefined)?.path;
    return typeof path === "string" ? deps.realpath(isAbsolute(path) ? path : resolve(cwd, path)) : undefined;
  };

  // A call holds back the watcher from tool_execution_start until it ends, keyed by its id. pi announces a call
  // before another extension may block it, so a blocked or aborted call can hold until the turn's end, which
  // releases every call that did not report an end.
  pi.on("tool_execution_start", (event, ctx) => {
    if (event.toolName === "bash") show.agentWillWrite(event.toolCallId, undefined);
    else if (event.toolName === "write" || event.toolName === "edit") {
      const path = pathOf(ctx.cwd, event.args);
      if (path) show.agentWillWrite(event.toolCallId, path);
    }
  });
  pi.on("turn_end", () => show.agentSettled());
  // The user's saves reach the agent as one net diff per file when a run starts, instead of one message per save.
  pi.on("before_agent_start", (_event, ctx) => {
    show.setContext(ctx);
    const message = show.agentStarting();
    return message ? { message } : undefined;
  });
  pi.on("agent_start", () => show.agentStarted());
  pi.on("agent_end", () => show.agentSettled());

  pi.on("tool_result", async (event, ctx) => {
    show.setContext(ctx);
    if (event.toolName === "bash") return show.agentWrote(event.toolCallId, undefined);
    if (event.toolName !== "write" && event.toolName !== "edit") return;
    const path = pathOf(ctx.cwd, event.input);
    if (!path) return;
    show.agentWrote(event.toolCallId, path);
    if (event.isError) return;
    // The agent reads the block problems of what it just wrote in the result of the write itself.
    const found = await show.problemsOfFile(ctx.cwd, path);
    const amended =
      found === undefined
        ? undefined
        : { content: [...event.content, { type: "text" as const, text: `\n\n${found}` }] };
    if (!ctx.hasUI || process.env[AUTO_OPEN_ENV] === "off") return amended;
    const followUp = show.miniSddFollowUp(path);
    if (followUp.length === 0) return amended;
    try {
      await show.show(
        ctx.cwd,
        followUp,
        basename(path) === "spec.md" ? "Spec proposed for approval" : `${basename(path)} written`,
        "page",
      );
    } catch (error) {
      ctx.ui.notify(`better-show could not open ${path}: ${(error as Error).message}`, "warning");
    }
    return amended;
  });

  const stopAnswers = pi.events.on(ANSWER_EVENT, show.onAnswer);
  const stopRequests = pi.events.on(DOCUMENTS_REQUEST_EVENT, show.onRequest);
  const stopViewer = pi.events.on(VIEWER_EVENT, show.onViewer);
  const stopReader = pi.events.on(READER_EVENT, (data) => void show.onReader(data));
  pi.on("session_shutdown", () => {
    stopReader();
    stopViewer();
    stopAnswers();
    stopRequests();
    show.shutdown();
  });
  return show;
}

export default function betterShow(pi: ExtensionAPI): void {
  install(pi);
}
