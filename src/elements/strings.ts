/** The words the elements show themselves: two locales, overridable per key through `configure({strings})`. */

export type Locale = "en" | "zh-Hant";

export interface Strings {
  send: string;
  sendAll: string;
  pickAndSend: string;
  sendNote: string;
  single: string;
  multi: string;
  text: string;
  optional: string;
  formProgress: string;
  /** Follows `formProgress` or `pickProgress` while something is still open. */
  blanksFine: string;
  pickProgress: string;
  sent: string;
  submitted: string;
  pick: string;
  picked: string;
  recommended: string;
  required: string;
  other: string;
  feedbackNote: string;
  otherComments: string;
  noFeedback: string;
  reviewFallback: string;
  enlarge: string;
  close: string;
  previousImage: string;
  nextImage: string;
  imagePosition: string;
  imageUnavailable: string;
  pageUnavailable: string;
  filter: string;
  rowCount: string;
  noRows: string;
  sortBy: string;
  yes: string;
  no: string;
  statusDone: string;
  statusDoing: string;
  statusTodo: string;
  statusBlocked: string;
  toneNote: string;
  toneOk: string;
  toneWarn: string;
  toneRisk: string;
  diagram: string;
  diagramSource: string;
  diagramFallback: string;
  diagramComment: string;
  diagramNode: string;
  diagramEdge: string;
  diagramGroup: string;
  /** How to move through a diagram's elements, for screen readers. */
  diagramKeys: string;
  diagramKindFlow: string;
  diagramKindState: string;
  diagramKindSequence: string;
  diagramKindClass: string;
  diagramKindEr: string;
  diagramKindChart: string;
  diagramNodes: string;
  /** `{title}` then `{desc}`: what the image's alt text reads. */
  diagramAlt: string;
  /** `{nodes}` then `{path}`: what the diagram's description reads. */
  diagramDesc: string;
  diff: string;
  table: string;
  mindmap: string;
  tree: string;
  treeExpandAll: string;
  treeCollapseAll: string;
  /** A folder's count of entries; `{n}` is the number. */
  treeEntries: string;
  suggestions: string;
  checklistProgress: string;
  stats: string;
  steps: string;
  options: string;
  cards: string;
  blockError: string;
}

export const STRINGS: Record<Locale, Strings> = {
  en: {
    send: "Send",
    sendAll: "Send all answers",
    pickAndSend: "Choose and send",
    sendNote: "Send comments only",
    single: "Single choice",
    multi: "Multiple choice",
    text: "Text",
    optional: "optional",
    formProgress: "{done} of {total} answered",
    blanksFine: "; blanks are fine",
    pickProgress: "{done} of {total} groups picked",
    sent: "Sent.",
    submitted: "Sent",
    pick: "Pick this",
    picked: "Picked",
    recommended: "Recommended",
    required: "requested",
    other: "Other (type your own)",
    feedbackNote: "Feedback (leave blank for none)",
    otherComments: "Other comments",
    noFeedback: "No feedback",
    reviewFallback: "Review",
    enlarge: "Enlarge",
    close: "Close",
    previousImage: "Previous",
    nextImage: "Next",
    imagePosition: "{n} of {total}",
    imageUnavailable: "Image not available",
    pageUnavailable: "Prototype page, not shown here: ",
    filter: "Filter rows",
    rowCount: "{n} of {total} rows",
    noRows: "No matching rows",
    sortBy: "Sort by {label}",
    yes: "Yes",
    no: "No",
    statusDone: "Done",
    statusDoing: "In progress",
    statusTodo: "To do",
    statusBlocked: "Blocked",
    toneNote: "Note",
    toneOk: "Tip",
    toneWarn: "Warning",
    toneRisk: "Caution",
    diagram: "Diagram",
    diagramSource: "Source",
    diagramFallback: "The diagram is not available here; its source is shown instead.",
    diagramComment: "Comment on {kind}: {text}",
    diagramNode: "node",
    diagramEdge: "edge",
    diagramGroup: "group",
    diagramKeys: "Arrow keys move between its elements; Enter or Space comments on one.",
    diagramKindFlow: "Flowchart",
    diagramKindState: "State diagram",
    diagramKindSequence: "Sequence diagram",
    diagramKindClass: "Class diagram",
    diagramKindEr: "Entity-relationship diagram",
    diagramKindChart: "Chart",
    diagramNodes: "{n} nodes",
    diagramAlt: "{title}, {desc}",
    diagramDesc: "{nodes}: {path}",
    diff: "Diff",
    table: "Table",
    mindmap: "Mind map",
    tree: "Directory tree",
    treeExpandAll: "Expand all",
    treeCollapseAll: "Collapse all",
    treeEntries: "entries: {n}",
    suggestions: "Suggested replies",
    checklistProgress: "{done} of {total} done",
    stats: "Metrics",
    steps: "Steps",
    options: "Options",
    cards: "Cards",
    blockError: "This block cannot be shown",
  },
  "zh-Hant": {
    send: "送出",
    sendAll: "送出全部答案",
    pickAndSend: "選擇並送出",
    sendNote: "只送出意見",
    single: "單選",
    multi: "可複選",
    text: "文字",
    optional: "選填",
    formProgress: "已填 {done} / {total} 題",
    blanksFine: "，留白也能送出",
    pickProgress: "已挑 {done} / {total} 組",
    sent: "已送出。",
    submitted: "已送出",
    pick: "選這個",
    picked: "已選",
    recommended: "推薦",
    required: "希望回答",
    other: "其他（自行填寫）",
    feedbackNote: "回饋（留白代表沒意見）",
    otherComments: "其他意見",
    noFeedback: "沒有意見",
    reviewFallback: "回饋",
    enlarge: "放大",
    close: "關閉",
    previousImage: "上一張",
    nextImage: "下一張",
    imagePosition: "第 {n} / {total} 張",
    imageUnavailable: "無法顯示圖片",
    pageUnavailable: "原型頁面（此處不顯示）：",
    filter: "篩選列",
    rowCount: "{n} / {total} 列",
    noRows: "沒有符合的列",
    sortBy: "依「{label}」排序",
    yes: "是",
    no: "否",
    statusDone: "完成",
    statusDoing: "進行中",
    statusTodo: "待辦",
    statusBlocked: "受阻",
    toneNote: "備註",
    toneOk: "提示",
    toneWarn: "警告",
    toneRisk: "注意",
    diagram: "圖表",
    diagramSource: "原始碼",
    diagramFallback: "這裡無法顯示圖表，改為顯示原始碼。",
    diagramComment: "針對{kind}留言：{text}",
    diagramNode: "節點",
    diagramEdge: "連線",
    diagramGroup: "群組",
    diagramKeys: "用方向鍵在元素之間移動，按 Enter 或空白鍵針對它留言。",
    diagramKindFlow: "流程圖",
    diagramKindState: "狀態圖",
    diagramKindSequence: "循序圖",
    diagramKindClass: "類別圖",
    diagramKindEr: "實體關聯圖",
    diagramKindChart: "XY 圖表",
    diagramNodes: "{n} 個節點",
    diagramAlt: "{title}，{desc}",
    diagramDesc: "{nodes}：{path}",
    diff: "差異",
    table: "表格",
    mindmap: "心智圖",
    tree: "目錄樹",
    treeExpandAll: "全部展開",
    treeCollapseAll: "全部收合",
    treeEntries: "{n} 項",
    suggestions: "建議回覆",
    checklistProgress: "已完成 {done} / {total}",
    stats: "指標",
    steps: "步驟",
    options: "選項",
    cards: "卡片",
    blockError: "無法顯示這個區塊",
  },
};

/** `zh`, `zh-TW`, `zh-Hant-HK` and the like choose Traditional Chinese; everything else English. */
export const localeOf = (tag: string | null | undefined): Locale => (/^zh/i.test(tag ?? "") ? "zh-Hant" : "en");

export const format = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
