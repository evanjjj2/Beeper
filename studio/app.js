(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const TOKENS = ["beep","beeP","beEp","beEP","bEep","bEeP","bEEp","bEEP","Beep","BeeP","BeEp","BeEP","BEep","BEeP","BEEp","BEEP"];
  const SAMPLE = "bEep BEEP Beep";
  const TAPE_SIZE = 30000;
  const MAX_STEPS = 1000000;
  let program = [], pairs = new Map(), vm = null, filename = "untitled.beep", running = false, runTimer = null;

  const STORAGE_KEY = "beeper-studio-draft-v1";
  function persistDraft() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ source: $("source").value, filename })); } catch (_) { /* storage may be unavailable in private/sandboxed contexts */ }
  }
  function restoreDraft() {
    try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); if (saved && typeof saved.source === "string") { $("source").value = saved.source; filename = typeof saved.filename === "string" ? saved.filename : "untitled.beep"; $("filename").textContent = filename; } } catch (_) { /* ignore invalid or unavailable local storage */ }
  }
  function parse(source) {
    const instructions = [];
    let i = 0, line = 1, col = 1;
    while (i < source.length) {
      const ch = source[i];
      if (/\s/.test(ch)) { if (ch === "\n") { line++; col = 1; } else col++; i++; continue; }
      const token = source.slice(i, i + 4);
      if (token.length !== 4 || !/^[Bb][Ee][Ee][Pp]$/.test(token)) {
        throw new Error("Invalid source at line " + line + ", column " + col + ": expected a four-letter Beeper token.");
      }
      const opcode = parseInt(token.split("").map(c => c === c.toUpperCase() ? "1" : "0").join(""), 2);
      instructions.push({ token, opcode, line, col });
      i += 4; col += 4;
    }
    const stack = [], map = new Map();
    instructions.forEach((ins, index) => {
      if (ins.opcode === 6) stack.push(index);
      if (ins.opcode === 5) {
        if (!stack.length) throw new Error("Unmatched loop end at line " + ins.line + ", column " + ins.col + ".");
        const start = stack.pop(); map.set(start, index); map.set(index, start);
      }
    });
    if (stack.length) {
      const ins = instructions[stack[stack.length - 1]];
      throw new Error("Unmatched loop start at line " + ins.line + ", column " + ins.col + ".");
    }
    return { instructions, pairs: map };
  }

  function fresh() {
    return { tape: new Uint8Array(TAPE_SIZE), ptr: 0, pc: 0, steps: 0, clip: 0, output: "", input: new TextEncoder().encode($("stdin").value), inputPos: 0, halted: false, error: null };
  }
  function current() { return vm.tape[vm.ptr]; }
  function executeOne() {
    if (!vm || vm.halted || vm.error) return false;
    if (vm.pc >= program.length) { vm.halted = true; return false; }
    if (vm.steps >= MAX_STEPS) { vm.error = "Execution stopped: step limit reached."; vm.halted = true; return false; }
    const ins = program[vm.pc], op = ins.opcode;
    vm.steps++;
    switch (op) {
      case 15: vm.tape[vm.ptr] = (current() + 1) & 255; break;
      case 14: vm.tape[vm.ptr] = (current() - 1) & 255; break;
      case 13: vm.tape[vm.ptr] = (current() + 10) & 255; break;
      case 12: vm.tape[vm.ptr] = (current() - 10) & 255; break;
      case 11: if (vm.ptr === TAPE_SIZE - 1) throw new Error("Memory boundary reached: cannot move right."); vm.ptr++; break;
      case 10: if (vm.ptr === 0) throw new Error("Memory boundary reached: cannot move left."); vm.ptr--; break;
      case 9: vm.output += String.fromCharCode(current()); break;
      case 8: vm.output += String(current()); break;
      case 7: vm.tape[vm.ptr] = vm.inputPos < vm.input.length ? vm.input[vm.inputPos++] : 0; break;
      case 6: if (current() === 0) vm.pc = pairs.get(vm.pc); break;
      case 5: if (current() !== 0) vm.pc = pairs.get(vm.pc); break;
      case 4: vm.tape[vm.ptr] = 0; break;
      case 3: vm.clip = current(); break;
      case 2: vm.tape[vm.ptr] = vm.clip; break;
      case 1: if (current() === 0) vm.pc++; break;
      case 0: break;
    }
    vm.pc++;
    if (vm.pc >= program.length) vm.halted = true;
    return true;
  }
  function stopRun() { running = false; if (runTimer) clearTimeout(runTimer); runTimer = null; $("runBtn").textContent = "▶ Run"; }
  function showDiagnostic(message, kind="") { const el=$("diagnostic"); el.textContent=message; el.className="message "+kind; }
  function render() {
    if (!vm) return;
    $("pc").textContent = Math.min(vm.pc, program.length) + " / " + program.length;
    $("ptr").textContent = vm.ptr;
    $("cell").textContent = current();
    $("steps").textContent = vm.steps.toLocaleString();
    $("output").textContent = vm.output;
    $("tokenCount").textContent = program.length + (program.length === 1 ? " instruction" : " instructions");
    const start = Math.max(0, Math.min(TAPE_SIZE - 8, vm.ptr - 3));
    $("memory").innerHTML = "";
    for (let n=start;n<start+8;n++) {
      const item=document.createElement("div"); item.className="cell"+(n===vm.ptr?" active":"");
      const small=document.createElement("small"); small.textContent=n;
      item.append(small,document.createTextNode(vm.tape[n])); $("memory").append(item);
    }
    if (vm.error) { showDiagnostic(vm.error,"error"); $("state").textContent="Error"; $("state").className="status error"; }
    else if (vm.halted) { showDiagnostic("Program finished. "+vm.steps+" instruction steps executed.","success"); $("state").textContent="Finished"; $("state").className="status"; }
    else { showDiagnostic("Ready. Use Run or Step to execute."); $("state").textContent="Ready"; $("state").className="status"; }
    $("stepBtn").disabled = vm.halted || !!vm.error;
  }
  function loadProgram(resetInput=true) {
    stopRun();
    try {
      const parsed=parse($("source").value); program=parsed.instructions; pairs=parsed.pairs; vm=fresh();
      if (!program.length) showDiagnostic("The source editor is empty.");
      else showDiagnostic("Parsed "+program.length+" instructions successfully.","success");
      render();
    } catch(e) {
      program=[]; vm=fresh(); vm.error=e.message; vm.halted=true; render();
    }
  }
  function step() {
    if (!vm || vm.halted || vm.error) return;
    try { executeOne(); render(); } catch(e) { vm.error=e.message; vm.halted=true; stopRun(); render(); }
  }
  function runChunk() {
    if (!running) return;
    try {
      let count=0;
      while(count++<250 && !vm.halted && !vm.error) executeOne();
      render();
      if (vm.halted || vm.error) stopRun();
      else runTimer=setTimeout(runChunk,0);
    } catch(e) { vm.error=e.message; vm.halted=true; stopRun(); render(); }
  }
  $("runBtn").addEventListener("click",()=>{
    if(running){stopRun();return;}
    if(!vm || vm.halted || vm.error) loadProgram();
    if(!program.length || vm.error) return;
    running=true; $("runBtn").textContent="Ⅱ Pause"; $("state").textContent="Running"; $("state").className="status busy"; runChunk();
  });
  $("stepBtn").addEventListener("click",()=>{if(!vm || vm.halted || vm.error)loadProgram();step();});
  $("resetBtn").addEventListener("click",()=>loadProgram());
  $("source").addEventListener("input",()=>{stopRun();persistDraft();try{const p=parse($("source").value);$("tokenCount").textContent=p.instructions.length+" instructions";$("state").textContent="Edited";$("state").className="status busy";}catch(e){$("tokenCount").textContent="Syntax issue";$("state").textContent="Syntax error";$("state").className="status error";}});
  $("sampleBtn").addEventListener("click",()=>{$("source").value=SAMPLE;filename="example.beep";$("filename").textContent=filename;loadProgram();});
  $("clearBtn").addEventListener("click",()=>{$("source").value="";filename="untitled.beep";$("filename").textContent=filename;loadProgram();});
  $("newBtn").addEventListener("click",()=>{if($("source").value.trim()&&!confirm("Start a new file? Unsaved changes will be lost."))return;$("source").value="";filename="untitled.beep";$("filename").textContent=filename;loadProgram();});
  $("openBtn").addEventListener("click",()=>$("fileInput").click());
  $("fileInput").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;$("source").value=await f.text();filename=f.name;$("filename").textContent=filename;loadProgram();e.target.value="";});
  $("saveBtn").addEventListener("click",()=>{const blob=new Blob([$("source").value],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename.endsWith(".beep")?filename:filename+".beep";a.click();URL.revokeObjectURL(url);});
  $("copyOutput").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("output").textContent);showDiagnostic("Output copied to clipboard.","success");}catch{showDiagnostic("Clipboard access is unavailable in this browser.","error");}});
  window.addEventListener("keydown",e=>{if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k==="enter"){e.preventDefault();$("runBtn").click();}else if(k==="s"){e.preventDefault();$("saveBtn").click();}else if(k==="o"){e.preventDefault();$("openBtn").click();}});
  window.addEventListener("beforeunload",()=>persistDraft());
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
  restoreDraft();
  loadProgram();
})();