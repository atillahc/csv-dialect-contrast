const test = require("node:test");
const assert = require("node:assert/strict");
const {parse, firstDifference} = require("./parser");
const values = (text,d=",") => parse(text,d).records.map(r=>r.fields);

test("two regular tables, different first split", () => {
  const text = "id,name;label\n1,A;B";
  assert.deepEqual(values(text), [["id","name;label"],["1","A;B"]]);
  assert.deepEqual(values(text,";"), [["id,name","label"],["1,A","B"]]);
  assert.deepEqual(firstDifference(parse(text,","),parse(text,";")), {start:2,end:3,side:"A"});
  assert.equal(firstDifference(parse('","',","),parse('","',";")),null);
});
test("quoted CRLF, embedded separators, doubled quote and offsets", () => {
  const result = parse('"a,b\r\nc","d""e"\r\nx,',",");
  assert.deepEqual(result.records[0].fields, ["a,b\r\nc",'d"e']);
  assert.equal(result.records[1].start,17);
  assert.deepEqual(result.records[1].fields,["x",""]);
});
test("empty records and fields", () => {
  assert.deepEqual(values(""),[]);
  assert.deepEqual(values('\n,,\r\n""\n'),[[""],["","",""],[""]]);
});
test("strict syntax", () => {
  for (const s of ['"a','ab"','"x" ','"a"b',"a\rb","\0","\ud800"])
    assert.throws(()=>parse(s,","));
  assert.throws(()=>parse("a",":"));
});
test("Unicode, literal text and variable widths", () => {
  const {records,splits} = parse("🧭İ|ç\n=2+2\n<x>| ","|");
  assert.equal(splits[0],3);
  assert.deepEqual(records.map(r=>r.mismatch),[false,true,false]);
  assert.deepEqual(records[2].fields,["<x>"," "]);
  assert.deepEqual(values("a\tb","\t"),[["a","b"]]);
});
test("inclusive limits and rejection above each", () => {
  for (const [s,extra,match] of [
    ["é".repeat(16384),"a",/bytes/],
    ["\n".repeat(200),"a",/lines/],
    [",".repeat(63),",",/fields/],
    [(",".repeat(19)+"\n").repeat(100),"a",/cells/]
  ]) {
    parse(s,",");
    assert.throws(()=>parse(s+extra,","),match);
  }
});
test("UTF-16 ranges include quoted breaks, exclude record endings", () => {
  for (const [newline, end, next] of [["\r\n",7,9],["\n",6,7]]) {
    const text = '"🧭' + newline + 'X"' + newline + 'Z,A;B';
    const a = parse(text, ","), b = parse(text, ";");
    for (const result of [a,b]) {
      assert.deepEqual(result.records.map(r=>[r.start,r.end]), [[0,end],[next,next+5]]);
      assert.deepEqual(result.records[0].fields, ["🧭"+newline+"X"]);
    }
    assert.deepEqual(firstDifference(a,b), {start:next+1,end:next+2,side:"A"});
  }
});
test("emoji costs two UTF-16 units and four UTF-8 bytes", () => {
  const text = "🧭".repeat(8192);
  assert.equal(parse(text,",").records[0].end,16384);
  assert.throws(()=>parse(text+"x",","),/bytes/);
});
test("physical lines count inside quotes", () => {
  const text = '"'+ "x\r\n".repeat(199);
  assert.equal(parse(text+'"\r\n',",").records.length,1);
  assert.throws(()=>parse(text+'x\r\n"',","),/lines/);
});
test("error spans stay within input and cover whole code points", () => {
  for (const [text,offset,end] of [
    [",".repeat(64),64,64], ['"a"🧭',3,5], ["🧭\rx",2,3],
    [(",".repeat(19)+"\n").repeat(100)+"x",2000,2000]
  ]) assert.throws(()=>parse(text,","), {offset,end});
});
