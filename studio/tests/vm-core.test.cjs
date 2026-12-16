const test=require("node:test");
const assert=require("node:assert/strict");
const VM=require("../vm-core.js");
const parse=source=>VM.parse(source);
const execute=(source,options)=>VM.run(VM.createMachine(parse(source),options));
const token=(name,count)=>Array(count).fill(name).join(" ");
test("case-encoded tokens decode to all sixteen opcodes",()=>{
  const names=["beep","beeP","beEp","beEP","bEep","bEeP","bEEp","bEEP","Beep","BeeP","BeEp","BeEP","BEep","BEeP","BEEp","BEEP"];
  assert.deepEqual(parse(names.join(" ")).instructions.map(x=>x.opcode),Array.from({length:16},(_,i)=>i));
});
test("increments and wraps byte cells",()=>{assert.equal(execute("bEep BEEP Beep").outputBytes.join(""),"1");assert.equal(execute("bEep BEEp Beep").outputBytes.join(""),"255");});
test("add ten and subtract ten wrap modulo 256",()=>{
  assert.equal(execute("bEep "+token("BEeP",26)+" Beep").outputBytes.join(""),"4");
  assert.equal(execute("bEep BEep Beep").outputBytes.join(""),"246");
});
test("loops execute and nested loops are paired",()=>{
  assert.equal(execute("bEep "+token("BEEP",3)+" bEEp BEEp bEeP Beep").outputBytes.join(""),"0");
  assert.equal(execute("bEep BEEP BEEP bEEp BEEP bEEp BEEp bEeP BEEp bEeP Beep").outputBytes.join(""),"0");
});
test("conditional skip skips exactly one decoded instruction",()=>{assert.equal(execute("bEep beeP BEEP Beep").outputBytes.join(""),"0");});
test("clip register copies and pastes a byte",()=>{
  const source="bEep BEEP BEEP beEP BeEP BEEP beEp Beep";
  assert.equal(execute(source).outputBytes.join(""),"2");
});
test("input reads UTF-8 bytes and EOF becomes zero",()=>{
  assert.equal(execute("bEep bEEP Beep",{input:"A"}).outputBytes.join(""),"65");
  assert.equal(execute("bEep bEEP Beep").outputBytes.join(""),"0");
});
test("ASCII output preserves byte values",()=>{assert.deepEqual(execute("bEep BEEP BeeP").outputBytes,[1]);});
test("parser rejects invalid tokens and unmatched loops",()=>{
  assert.throws(()=>parse("BEEP nope"),/Invalid source/);
  assert.throws(()=>parse("bEeP"),/Unmatched loop end/);
  assert.throws(()=>parse("bEEp"),/Unmatched loop start/);
});
test("pointer boundaries and instruction budget are enforced",()=>{
  assert.throws(()=>VM.run(VM.createMachine(parse("BeEp"),{tapeSize:2})).error,/cannot move left/);
  assert.throws(()=>VM.run(VM.createMachine(parse("bEep BeEP"),{tapeSize:1})).error,/cannot move right/);
  const vm=VM.run(VM.createMachine(parse("bEep BEEP bEEp bEeP"),{maxSteps:8}));
  assert.match(vm.error,/step limit/);
});
