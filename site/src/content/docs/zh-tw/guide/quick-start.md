---
title: 快速開始
description: 要一個頁面、點一點回答，並在 page 與 edit 兩種檢視之間選擇。
---

1. **請 agent 給你看點東西。** 「把兩個快取方案攤開，讓我挑一個」就夠了。agent 會寫一個帶區塊的 Markdown 檔並呼叫 `show_doc`；呼叫會立刻回傳，所以 agent 不會等你。
2. **讀頁面。** `view: "page"` 會在預設瀏覽器開啟頁面。選取一段文字就能留言，意見面板會連同整體意見一起收集你的留言。
3. **先看按鈕再作答。** 在下圖的 `form` 裡可以隨時改選，最後再一起送出。在獨立的 `options` 區塊按「選擇並送出」，就會立刻送出該選項。
4. **agent 把你的答案當成訊息讀。** 它會 steer 進進行中的一輪，agent 閒置時則開始新的一輪。

![在同一份表單選擇快取的儲存方式、保留時間和額外功能](/pi-better-show/images/decide.png)

你在上面的表單按下 **Send all answers**，agent 收到：

```text
User submitted a form in the HTML review pane:
- store: Postgres
- ttl: week
- extras: Nightly backup, Metrics
- note: The API runs on two hosts next month.
```

## 試填表單

用 `show_doc` 的頁面檢視開啟[報表範例](https://github.com/wayne930242/pi-better-show/blob/main/examples/report.md)。
先選多久收到一次報表，再勾選要看的內容，可以選好幾項。
標示「建議」的選項需要自己點選才算作答。
進度顯示已填幾題，同一題勾選好幾項也只算一題。留白也能送出。
按「送出全部答案」，兩題的答案和其他意見就會一起送出。

## Page 或 edit

`show_doc` 有兩種檢視。用 page 做決定，用編輯器寫東西。

| 檢視 | 開啟 | 適合 | 你的答案 |
| --- | --- | --- | --- |
| `page` | 你的預設瀏覽器 | 閱讀與決定：區塊、圖、要比較的設計 | 點擊、表單與留言，各自以一則訊息送出 |
| `edit`（預設） | 你的編輯器 | 想就地修改的 spec 與草稿 | 你的儲存，每個檔案一份淨 diff |

要把整份 Markdown 原文貼到別處，按頁首的「複製 Markdown」。
agent 編輯檔案時，開啟的頁面會重新載入。關掉最後一個分頁，頁面伺服器 30 秒後停止，除非編輯器文件、檢視器或讀取器還需要它；下一次 `show_doc` 會再啟動它。

<details>
<summary>你可能會看到</summary>

- 一則通知說你的編輯會隨你的下一則訊息送到 agent：在 `edit` 檢視中，agent 會在你的下一輪開始時讀你的儲存，或在它工作時你停止儲存 3 秒後讀。
- agent 的 `write` 或 `edit` 結果裡有一行像 `Block problems in questions.md:` 並帶行號：某個區塊剖析失敗，頁面會顯示它的原始碼與原因，直到修好。
- 一份 `Mini SDD` spec（`docs/specs/<slug>/spec.md` 且帶 `Status: proposed`）自己開啟。`PI_BETTER_SHOW_AUTO_OPEN=off` 可以停用。

</details>

## 接著

- [概念](/pi-better-show/zh-tw/guide/concepts/)：區塊、答案與純文字備援。
- [意見](/pi-better-show/zh-tw/guide/feedback/)：對文字與圖留言。
- [區塊參考](/pi-better-show/zh-tw/reference/blocks/)：每一種區塊。
