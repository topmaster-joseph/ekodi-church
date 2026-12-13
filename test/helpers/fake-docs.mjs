// Minimal stand-in for Apps Script DocumentApp, built from the simple tree
// used by the Google sync fixtures ({ p } paragraphs, { t } tables, { img }).
const T = { PARAGRAPH: 'PARAGRAPH', LIST_ITEM: 'LIST_ITEM', TABLE: 'TABLE', TABLE_ROW: 'TABLE_ROW', TABLE_CELL: 'TABLE_CELL', BODY_SECTION: 'BODY_SECTION', INLINE_IMAGE: 'INLINE_IMAGE' };
// Apps Script hands out a fresh wrapper object on every lookup, so two lookups of
// the same element are never ===. fakeDocument(tree, { freshWrappers: true }) mimics that.
const RAW = Symbol('raw');
let fresh = false;
const wrap = n => (fresh && n ? new Proxy(n, { get: (t, k) => (k === RAW ? t : Reflect.get(t, k)) }) : n);
const raw = n => (n && n[RAW]) || n;
class Node {
  constructor(type) { this.type = type; this.children = []; this.parent = null; }
  getType() { return this.type; }
  getParent() { return this.parent; }
  getNumChildren() { return this.children.length; }
  getChild(i) { return wrap(this.children[i]); }
  getChildIndex(c) { return this.children.indexOf(raw(c)); }
  removeChild(c) { c = raw(c); const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; return this; }
  removeFromParent() { if (this.parent) this.parent.removeChild(this); return this; }
  add(c, i = this.children.length) { c.parent = this; this.children.splice(i, 0, c); return c; }
  getText() { return this.children.map(c => c.getText()).join(this.type === T.TABLE_CELL || this.type === T.BODY_SECTION ? '\n' : this.type === T.TABLE_ROW ? '\t' : '\n'); }
  findElement(type) { const walk = n => { for (const c of n.children) { if (c.type === type) return c; const f = walk(c); if (f) return f; } return null; }; const f = walk(this); return f ? { getElement: () => f } : null; }
  asTable() { return this; } asParagraph() { return this; } asListItem() { return this; } asText() { return this; } asInlineImage() { return this; }
}
class Para extends Node {
  constructor(text) { super(T.PARAGRAPH); this.text = text; this.image = null; }
  getText() { return this.text; }
  setText(t) { this.text = t; return this; }
  replaceText(re, rep) { this.text = this.text.replace(new RegExp(re), rep); return this; }
  copy() { const p = new Para(this.text); return p; }
  insertInlineImage(i, blob) { const img = new Img(blob.w, blob.h); return this.add(img, i); }
}
class Img extends Node {
  constructor(w = 400, h = 300) { super(T.INLINE_IMAGE); this.w = w; this.h = h; }
  getText() { return ''; } getWidth() { return this.w; } getHeight() { return this.h; }
  setWidth(w) { this.w = w; return this; } setHeight(h) { this.h = h; return this; }
}
class Cell extends Node { constructor() { super(T.TABLE_CELL); } }
class Row extends Node {
  constructor() { super(T.TABLE_ROW); }
  getNumCells() { return this.children.length; } getCell(i) { return wrap(this.children[i]); }
  copy() { const r = new Row(); this.children.forEach(c => { const n = r.add(new Cell()); n.add(new Para(c.getText())); }); return r; }
}
class Table extends Node {
  constructor() { super(T.TABLE); }
  getNumRows() { return this.children.length; } getRow(i) { return wrap(this.children[i]); }
  appendTableRow(r) { return this.add(r); }
}
class Container extends Node {
  insertParagraph(i, p) { return this.add(p, i); }
  insertListItem(i, p) { return this.add(p, i); }
}
Object.setPrototypeOf(Cell.prototype, Container.prototype);
function build(tree, into) {
  tree.forEach(n => {
    if (typeof n.p === 'string') { const p = into.add(new Para(n.p)); if (n.img !== undefined) p.add(new Img(382, 238)); }
    else if (n.t) { const t = into.add(new Table()); n.t.forEach(r => { const row = t.add(new Row()); r.forEach(c => { const cell = row.add(new Cell()); build(c.length ? c : [{ p: '' }], cell); }); }); }
  });
}
export function fakeDocument(tree, opts = {}) {
  fresh = false;
  const body = new Container(T.BODY_SECTION);
  build(tree, body);
  fresh = !!opts.freshWrappers;
  return { getBody: () => body };
}
export const DocumentApp = { ElementType: T };
