const test=require("node:test");
const assert=require("node:assert/strict");
const VM=require("../vm-core.js");
const parse=source=>VM.parse(source);
const execute=(source,options)=>VM.run(VM.createMachine(parse(source),options));
const token=(name,count)=>Array(count).fill(name).join(" ");
const outputText=vm=>new TextDecoder().decode(new Uint8Array(vm.outputBytes));

test("case-encoded tokens decode to all sixteen opcodes",()=>{
  const names=["beep","beeP","beEp","beEP","bEep","bEeP","bEEp","bEEP","Beep","BeeP","BeEp","BeEP","BEep","BEeP","BEEp","BEEP"];
  for(let opcode=0;opcode<16;opcode++){
    if(opcode===5||opcode===6)continue;
    assert.equal(parse(names[opcode]).instructions[0].opcode,opcode);
  }
  assert.deepEqual(parse("bEEp bEeP").instructions.map(x=>x.opcode),[6,5]);
});
test("increments and wraps byte cells",()=>{
  assert.equal(outputText(execute("bEep BEEP Beep")),"1");
  assert.equal(outputText(execute("bEep BEEp Beep")),"255");
});
test("add ten and subtract ten wrap modulo 256",()=>{
  assert.equal(outputText(execute("bEep "+token("BEeP",26)+" Beep")),"4");
  assert.equal(outputText(execute("bEep BEep Beep")),"246");
});
test("loops execute and nested loops are paired",()=>{
  assert.equal(outputText(execute("bEep "+token("BEEP",3)+" bEEp BEEp bEeP Beep")),"0");
  assert.equal(outputText(execute("bEep BEEP BEEP bEEp BEEP bEEp BEEp bEeP bEeP Beep")),"0");
});
test("conditional skip skips exactly one decoded instruction",()=>{
  assert.equal(outputText(execute("bEep beeP BEEP Beep")),"0");
});
test("clip register copies and pastes a byte",()=>{
  const source="bEep BEEP BEEP beEP BeEP BEEP beEp Beep";
  assert.equal(outputText(execute(source)),"2");
});
test("input reads UTF-8 bytes and EOF becomes zero",()=>{
  assert.equal(outputText(execute("bEep bEEP Beep",{input:"A"})),"65");
  assert.equal(outputText(execute("bEep bEEP Beep")),"0");
});
test("ASCII output preserves byte values",()=>{
  assert.deepEqual(execute("bEep BEEP BeeP").outputBytes,[1]);
});
test("parser rejects invalid tokens and unmatched loops",()=>{
  assert.throws(()=>parse("BEEP nope"),/Invalid source/);
  assert.throws(()=>parse("bEeP"),/Unmatched loop end/);
  assert.throws(()=>parse("bEEp"),/Unmatched loop start/);
});
test("pointer boundaries and instruction budget are enforced",()=>{
  assert.match(VM.run(VM.createMachine(parse("BeEp"),{tapeSize:2})).error,/cannot move left/);
  assert.match(VM.run(VM.createMachine(parse("bEep BeEP"),{tapeSize:1})).error,/cannot move right/);
  const vm=VM.run(VM.createMachine(parse("bEep BEEP bEEp bEeP"),{maxSteps:8}));
  assert.match(vm.error,/step limit/);
});
