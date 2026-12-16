# 訂閱專案報表

兩題都填好再送出。送出前可以隨時改選。

```form
questions:
  - name: 頻率
    label: 多久收到一次報表？
    type: single
    required: true
    other: false
    choices:
      - label: 每天
        note: |-
          當天就能看到異常。
          每天會收到一封信。
      - label: 每週
        recommended: 建議
        note: |-
          週一看完上週的進度。
          臨時變動要等下一期才看得到。
  - name: 內容
    label: 報表要放哪些內容？
    type: multi
    required: true
    other: false
    choices: [完成進度, 逾期項目, 工時統計]
```
