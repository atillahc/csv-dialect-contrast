"use strict";

const Dialect = (() => {
  const limits = Object.freeze({ bytes: 32768, lines: 200, fields: 64, cells: 2000 });
  const delimiters = [",", ";", "\t", "|"];

  class InputError extends Error {
    constructor(message, offset, length = 1) {
      super(message);
      this.offset = offset;
      if (offset != null) this.end = offset + length;
    }
  }

  function validate(text) {
    if (text.length > limits.bytes || new TextEncoder().encode(text).length > limits.bytes)
      throw new InputError("Input exceeds 32,768 UTF-8 bytes.");
    const invalid = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ud800-\udfff]|\r(?!\n)/u.exec(text);
    if (invalid) throw new InputError("Unsupported control, invalid Unicode or bare CR.", invalid.index);
    const lines = text.split("\n").length - Number(text.endsWith("\n"));
    if (lines > limits.lines) throw new InputError("Input exceeds 200 physical lines.");
  }

  function parse(text, delimiter) {
    if (!delimiters.includes(delimiter)) throw new InputError("Unsupported delimiter.");
    validate(text);
    const records = [], splits = [];
    let i = 0, cells = 0;
    while (i < text.length) {
      const start = i, fields = [];
      while (true) {
        // A field may be empty, even at EOF. Point at its start boundary.
        if (fields.length >= limits.fields) throw new InputError("Record exceeds 64 fields.", i, 0);
        if (++cells > limits.cells) throw new InputError("Table exceeds 2,000 cells.", i, 0);
        const from = i;
        let value = "";
        if (text[i] === '"') {
          i++;
          while (true) {
            if (i === text.length) throw new InputError("Unclosed quoted field. Opening quote here.", from);
            if (text[i] !== '"') value += text[i++];
            else if (text[++i] === '"') { value += '"'; i++; }
            else break;
          }
          if (i < text.length && ![delimiter, "\r", "\n"].includes(text[i]))
            throw new InputError("Expected a delimiter or line ending after closing quote.", i,
              text.codePointAt(i) > 0xffff ? 2 : 1);
        } else {
          while (i < text.length && ![delimiter, "\r", "\n"].includes(text[i])) {
            if (text[i] === '"') throw new InputError("Quote inside an unquoted field.", i);
            i++;
          }
          value = text.slice(from, i);
        }
        fields.push(value);
        if (text[i] !== delimiter) break;
        splits.push(i++);
      }
      records.push({ start, end: i, fields, mismatch: !!records.length && fields.length !== records[0].fields.length });
      if (i < text.length) i += text[i] === "\r" ? 2 : 1;
    }
    return { records, splits };
  }

  function firstDifference(a, b) {
    const left = a.splits, right = b.splits;
    let i = 0;
    while (i < left.length && left[i] === right[i]) i++;
    const start = Math.min(left[i] ?? Infinity, right[i] ?? Infinity);
    return start === Infinity ? null : { start, end: start + 1, side: left[i] === start ? "A" : "B" };
  }

  return { parse, validate, limits, firstDifference, InputError };
})();
if (typeof module !== "undefined") module.exports = Dialect;
