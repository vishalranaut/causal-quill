# causal-quill

Preserve cursor positions through offline merges.

Replicas retain immutable insertions keyed by a Lamport counter and replica ID. Siblings sort newest first. Deletes become tombstones even when they arrive before insertion. Cursor anchors resolve to visible offsets by walking descendants in deterministic order.

## Run the checks

Use Node.js 24.12 or newer and npm. From the repository root run the same checks as CI.

```sh
bash verify.sh
```

## Executable example

[Source](src/index.ts) · [Full test suite](engine.test.mjs) · [Design decision](docs/design.md)

The excerpt below comes from the test suite.

```typescript
import { test } from "node:test";
import a from "node:assert/strict";
import { Document } from "./src/index.ts";
test("out-of-order insertion and deleted anchor", () => {
  const r = new Document("r"),
    x = r.insert("", "a"),
    y = r.insert(x.id, "🙂");
  const b = new Document("b");
  b.apply(y);
  a.equal(b.view().text, "");
  b.apply({ remove: x.id });
  b.apply(x);
  a.equal(b.view().text, "🙂");
  a.equal(b.view().anchors.get(x.id), 0);
  a.throws(() => b.apply({ ...x, ch: "b" }));
});
test("replicas converge under retransmission and concurrency", () => {
  let p = new Document("p"),
    q = new Document("q"),
    ops = [];
  for (let i = 0; i < 90; i++) {
    const x = p.insert("", "p"),
      y = q.insert("", "q");
    ops.push(x, y);
    if (i % 3 === 0) ops.push({ remove: y.id });
  }
```

## Limits

Use unique replica IDs. Anchors count Unicode code points. Metadata grows with edit history and unresolved parents remain invisible until supplied. Input represents trusted replica events.

## Further work

Merge text formatting. See [contribution notes](CONTRIBUTING.md) and [license](LICENSE).
