"use strict";
const $ = id => document.getElementById(id);
const source = $("source"), evidence = $("evidence");
const example = "id,name;label\n1,A;B";
let raw = "", revision = 0;

function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

const panes = ["A", "B"].map((side, index) => {
  const panel = element("section", undefined, side);
  const head = element("div", undefined, "head");
  const label = element("label", "Delimiter");
  const select = element("select");
  select.id = label.htmlFor = "delimiter" + side;
  select.setAttribute("aria-label", "Delimiter " + side);
  for (const [name, char] of [["Comma  ( , )", ","], ["Semicolon  ( ; )", ";"], ["Tab  ( ⇥ )", "\t"], ["Pipe  ( | )", "|"]])
    select.add(new Option(name, char));
  select.selectedIndex = index;
  select.onchange = () => { if (!suspended) render(); };
  head.append(element("b", side), label, select);
  const body = element("div");
  panel.append(head, body);
  $("tables").append(panel);
  return { side, select, body };
});

function describe(error) {
  return error.message + (error.offset == null ? "" : " At [" + error.offset + ", " + error.end + ").");
}

function preview({ side, select, body }) {
  body.replaceChildren();
  if (!raw) return;
  let result;
  try { result = Dialect.parse(raw, select.value); }
  catch (error) {
    body.append(element("p", describe(error), "error"));
    return;
  }
  const rows = result.records;
  const changes = rows.filter(r => r.mismatch).length;
  const summary = element("div", undefined, "summary");
  summary.append(element("span", rows.length + (rows.length === 1 ? " record" : " records")),
    element("span", changes ? changes + " differing in width" : "Consistent width", changes ? "warn" : "steady"));
  const scroll = element("div", undefined, "scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Table " + side);
  const table = element("table");
  const header = table.createTHead().insertRow();
  const width = Math.max(...rows.map(row => row.fields.length));
  for (const title of ["Record", "Fields", ...Array.from({length: width}, (_, i) => "Field " + (i+1))])
    header.append(element("th", title));
  const tbody = table.createTBody();
  rows.forEach(({fields, start, end, mismatch}, i) => {
    const tr = tbody.insertRow();
    const th = element("th", String(i+1));
    th.append(element("small", "[" + start + ", " + end + ")"));
    tr.append(th, element("td", (mismatch ? "⚠ " : "") + fields.length, mismatch ? "warn" : ""));
    for (const field of fields) tr.append(element("td", field || "empty", field ? "" : "empty"));
  });
  scroll.append(table);
  body.append(summary, scroll);
  return result;
}

function render() {
  const [a,b] = panes.map(preview);
  evidence.className = "";
  evidence.replaceChildren();
  if (!raw) evidence.textContent = "Paste text or open a local UTF-8 file to compare.";
  else if (!a || !b) {
    evidence.className = "error";
    evidence.textContent = "Comparison unavailable. Check the errors below.";
  } else {
    const diff = Dialect.firstDifference(a,b);
    if (!diff) {
      evidence.textContent = "Both selections produce the same field boundaries.";
      return;
    }
    const {start,end,side} = diff;
    const line = raw.slice(0,start).split("\n").length;
    const excerpt = element("code");
    const before = Array.from(raw.slice(0,start).split("\n").pop());
    const after = Array.from(raw.slice(end).split(/\r?\n/)[0]);
    excerpt.append((before.length > 12 ? "…" : "") + before.slice(-12).join(""),
      element("mark", raw[start] === "\t" ? "⇥" : raw[start], side),
      after.slice(0,12).join("") + (after.length > 12 ? "…" : ""));
    evidence.append(element("strong","First difference"), excerpt,
      element("span", "Line " + line + " · [" + start + ", " + end + ")"),
      element("span", side + " splits here. " + (side === "A" ? "B" : "A") + " keeps it as text."));
  }
}

let suspended = false;
function load(text, fileBytes, hasBOM) {
  suspended = false;
  revision++;
  raw = text;
  if (source.value !== text.replace(/\r\n/g,"\n")) source.value = text;
  const lines = text.split("\n").length - Number(text.endsWith("\n"));
  $("numbers").textContent = Array.from({length: lines}, (_,i) => i+1).join("\n");
  $("numbers").scrollTop = source.scrollTop;
  $("size").textContent = (fileBytes ?? new TextEncoder().encode(text).length) + " bytes" +
    (fileBytes != null ? " · file" + (hasBOM ? " · BOM removed" : "") +
      (text.includes("\r") ? " · CRLF preserved" : "") : " · editor (LF)");
  render();
}

function suspend(message, cls) {
  suspended = true;
  panes.forEach(({body}) => body.replaceChildren());
  evidence.className = cls;
  evidence.textContent = message;
}

function reject(error) {
  revision++;
  if (source.value !== raw.replace(/\r\n/g,"\n")) source.value = raw;
  suspend("Input rejected. " + describe(error) + " Previous source retained. Edit it or load another sample.", "error");
}

source.onscroll = () => { $("numbers").scrollTop = source.scrollTop; };
source.oninput = () => {
  try { Dialect.validate(source.value); load(source.value); }
  catch (error) { reject(error); }
};
source.onpaste = event => {
  event.preventDefault();
  const text = event.clipboardData.getData("text/plain");
  if (!text) return;
  try {
    Dialect.validate(text);
    const value = text.replace(/\r\n/g,"\n");
    Dialect.validate(source.value.slice(0,source.selectionStart) + value + source.value.slice(source.selectionEnd));
    source.setRangeText(value, source.selectionStart, source.selectionEnd, "end");
    load(source.value);
  } catch (error) { reject(error); }
};
source.ondrop = event => event.preventDefault();
$("example").onclick = () => load(example);
$("clear").onclick = () => { load(""); source.focus(); };
$("help").onclick = () => document.querySelector("dialog").showModal();
$("open").onclick = () => $("file").click();
$("file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = "";
  const current = ++revision;
  suspend("Reading file… Editing the source cancels this import.", "");
  try {
    if (file.size > Dialect.limits.bytes) throw new Dialect.InputError("File exceeds 32,768 bytes.");
    const bytes = await file.arrayBuffer();
    if (current !== revision) return;
    const data = new Uint8Array(bytes);
    const hasBOM = data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf;
    const text = new TextDecoder("utf-8", {fatal:true, ignoreBOM:false}).decode(data);
    Dialect.validate(text);
    load(text, file.size, hasBOM);
  } catch (error) {
    if (current === revision) reject(error instanceof Dialect.InputError ? error : new Error("Cannot read file as UTF-8."));
  }
};
load(example);
