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
  for (const x of ops) p.apply(x);
  for (const x of ops.reverse()) {
    q.apply(x);
    q.apply(x);
  }
  a.deepEqual(q.view(), p.view());
  a.equal(q.view().text.length, 150);
});

test("invalid anchors and tombstones cannot enter replica state", () => {
  const doc = new Document("a");
  for (const after of ["0@a", "01@a", "1", "1@", "1@A", "1@a@b"]) {
    a.throws(() => doc.apply({ id: "2@b", after, ch: "x" }));
    a.throws(() => doc.apply({ remove: after }));
  }
  a.equal(doc.insert("", "a").id, "1@a");
});
