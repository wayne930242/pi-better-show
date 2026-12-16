# Configure the session cache

The session cache outgrew the in-memory map.
Choose a store and its settings, then send them together.

> [!IMPORTANT] Migration window
> Either choice needs **one restart** of the API. Plan it outside business hours.

```form
questions:
  - name: store
    label: Where should we store the cache?
    required: true
    other: false
    choices:
      - label: SQLite
        recommended: true
        note: A local file needs no extra service but allows only one writer at a time.
      - label: Postgres
        note: Multiple hosts can write to our database at once. Each request crosses the network.
  - name: ttl
    label: How long should entries live?
    required: true
    choices: [1 hour, 1 day, {value: week, label: 1 week, recommended: true}]
  - name: extras
    label: What else should we enable?
    type: multi
    choices: [Nightly backup, Metrics]
  - name: note
    label: Anything I should know?
```
