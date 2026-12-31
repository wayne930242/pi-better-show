---
title: Quick start
description: Ask for a page, answer it by clicking, and choose between the page and edit views.
---

1. **Ask the agent to show you something.** "Lay out the two cache options and let me pick" is enough. The agent writes a Markdown file with blocks and calls `show_doc`; the call returns at once, so the agent is not waiting on you.
2. **Read the page.** `view: "page"` opens it in your default browser. Select a passage to comment on it, and the feedback panel collects your comments with an overall note.
3. **Check the button before you answer.** In the `form` below, you can change your choices until you submit them together. In a standalone `options` block, **Choose and send** sends that choice immediately.
4. **The agent reads your answer as a message.** It steers into a running turn, or starts a turn when the agent is idle.

![One form for the cache store, expiration time, and extras](/pi-better-show/images/decide.png)

When you press **Send all answers** on the form above, the agent receives:

```text
User submitted a form in the HTML review pane:
- store: Postgres
- ttl: week
- extras: Nightly backup, Metrics
- note: The API runs on two hosts next month.
```

## Try a form

Open the [report example](https://github.com/wayne930242/pi-better-show/blob/main/examples/report.md) with `show_doc` in page view.
Choose a frequency, then check one or more sections to include.
A recommendation is a suggestion, not a selection.
The count shows how many questions you have answered, even if you checked several boxes for one question. You can send with questions left blank.
Press **Send all answers** to send both answers and any comments in one message.

## Page or edit

`show_doc` has two views. Use the page to decide and the editor to write.

| View | Opens | Use it for | Your answer |
| --- | --- | --- | --- |
| `page` | Your default browser | Reading and deciding: blocks, diagrams, designs to compare | Clicks, forms, and comments, each sent as a message |
| `edit` (the default) | Your editor | Specs and drafts you want to change in place | Your saves, as one net diff per file |

To paste the whole Markdown file elsewhere, click **Copy Markdown** at the top of the page.
Open pages reload when the agent edits the file. Close the last tab and the page server stops after 30 seconds, unless an editor document, a viewer or a reader still needs it; the next `show_doc` starts it again.

<details>
<summary>What you may see</summary>

- A notice that your edits go to the agent with your next message: in `edit` view the agent reads your saves when your next run starts, or after you stop saving for 3 seconds while it works.
- A line in the agent's `write` or `edit` result such as `Block problems in questions.md:` with a line number: a block did not parse, and the page shows its source and the reason until it is fixed.
- A `Mini SDD` spec (`docs/specs/<slug>/spec.md` with `Status: proposed`) opening on its own. `PI_BETTER_SHOW_AUTO_OPEN=off` stops that.

</details>

## Next

- [Concepts](/pi-better-show/guide/concepts/): blocks, answers, and the text fallback.
- [Feedback](/pi-better-show/guide/feedback/): commenting on text and on diagrams.
- [Block reference](/pi-better-show/reference/blocks/): every block kind.
