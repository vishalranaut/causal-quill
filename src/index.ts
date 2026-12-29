export type Op = { id: string; after: string; ch: string } | { remove: string };
export class Document {
  private nodes = new Map<string, { id: string; after: string; ch: string }>();
  private tomb = new Set<string>();
  private time = 0;
  private site: string;
  constructor(site: string) {
    if (!/^[a-z]+$/.test(site)) throw Error("bad site");
    this.site = site;
  }
  apply(op: Op) {
    const stamp = (id: string) => Number(id.split("@")[0]);
    const valid = (id: string) =>
      /^[1-9][0-9]*@[a-z]+$/.test(id) && Number.isSafeInteger(stamp(id));
    if ("remove" in op) {
      if (!valid(op.remove)) throw Error("invalid tombstone");
      this.tomb.add(op.remove);
      return;
    }
    if (
      !valid(op.id) ||
      (op.after !== "" && !valid(op.after)) ||
      [...op.ch].length !== 1 ||
      (op.after && !(stamp(op.id) > stamp(op.after)))
    )
      throw Error("invalid causal order");
    const old = this.nodes.get(op.id);
    if (old && (old.ch !== op.ch || old.after !== op.after))
      throw Error("replica conflict");
    this.nodes.set(op.id, { ...op });
    this.time = Math.max(stamp(op.id), this.time);
  }
  insert(after: string, ch: string) {
    if (after && !this.nodes.has(after)) throw Error("unknown anchor");
    const op = { id: String(this.time + 1) + "@" + this.site, after, ch };
    this.apply(op);
    return op;
  }
  view() {
    const children = new Map<string, string[]>();
    for (const n of this.nodes.values()) {
      let row = children.get(n.after) ?? [];
      row.push(n.id);
      children.set(n.after, row);
    }
    for (const row of children.values())
      row.sort(
        (a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : a > b ? 1 : 0),
      );
    let stack = [""],
      visible: string[] = [],
      anchors = new Map<string, number>();
    while (stack.length) {
      const id = stack.pop()!;
      if (id && !this.tomb.has(id)) visible.push(this.nodes.get(id)!.ch);
      anchors.set(id, visible.length);
      for (const c of children.get(id) ?? []) stack.push(c);
    }
    return { text: visible.join(""), anchors };
  }
}
