(() => {
  "use strict";
  const $=id=>document.getElementById(id),Core=window.BeeperVMCore;
  const SAMPLE="bEep BEEP Beep",TAPE_SIZE=30000,MAX_STEPS=1000000;
  let vm=null,filename="untitled.beep",running=false,runTimer=null;
  const STORAGE_KEY="beeper-studio-draft-v1";
  function persistDraft(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({source:$("source").value,filename}));}catch(_){}}
  function restoreDraft(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");if(saved&&typeof saved.source==="string"){$("source").value=saved.source;filename=typeof saved.filename==="string"?saved.filename:"untitled.beep";$("filename").textContent=filename;}}catch(_){}}
  function stopRun(){running=false;if(runTimer)clearTimeout(runTimer);runTimer=null;$("runBtn").textContent="▶ Run";}
  function showDiagnostic(message,kind=""){const el=$("diagnostic");el.textContent=message;el.className="message "+kind;}
  function outputText(){return new TextDecoder().decode(new Uint8Array(vm.outputBytes));}
  function render(){
    if(!vm)return;
    $("pc").textContent=Math.min(vm.pc,vm.program.length)+" / "+vm.program.length;
    $("ptr").textContent=vm.ptr;$("cell").textContent=vm.tape[vm.ptr];$("steps").textContent=vm.steps.toLocaleString();
    $("output").textContent=outputText();$("tokenCount").textContent=vm.program.length+(vm.program.length===1?" instruction":" instructions");
    const start=Math.max(0,Math.min(TAPE_SIZE-8,vm.ptr-3));$("memory").innerHTML="";
    for(let n=start;n<start+8;n++){const item=document.createElement("div");item.className="cell"+(n===vm.ptr?" active":"");const small=document.createElement("small");small.textContent=n;item.append(small,document.createTextNode(vm.tape[n]));$("memory").append(item);}
    if(vm.error){showDiagnostic(vm.error,"error");$("state").textContent="Error";$("state").className="status error";}
    else if(vm.halted){showDiagnostic("Program finished. "+vm.steps+" instruction steps executed.","success");$("state").textContent="Finished";$("state").className="status";}
    else{showDiagnostic("Ready. Use Run or Step to execute.");$("state").textContent="Ready";$("state").className="status";}
    $("stepBtn").disabled=vm.halted||!!vm.error;
  }
  function loadProgram(){stopRun();try{const parsed=Core.parse($("source").value);vm=Core.createMachine(parsed,{tapeSize:TAPE_SIZE,maxSteps:MAX_STEPS,input:$("stdin").value});if(!parsed.instructions.length)showDiagnostic("The source editor is empty.");render();}catch(e){vm=Core.createMachine({instructions:[],pairs:new Map()},{tapeSize:TAPE_SIZE,maxSteps:MAX_STEPS});vm.error=e.message;vm.halted=true;render();}}
  function step(){if(!vm||vm.halted||vm.error)return;try{Core.step(vm);render();}catch(e){vm.error=e.message;vm.halted=true;stopRun();render();}}
  function runChunk(){if(!running)return;try{let count=0;while(count++<250&&!vm.halted&&!vm.error)Core.step(vm);render();if(vm.halted||vm.error)stopRun();else runTimer=setTimeout(runChunk,0);}catch(e){vm.error=e.message;vm.halted=true;stopRun();render();}}
  $("runBtn").addEventListener("click",()=>{if(running){stopRun();return;}if(!vm||vm.halted||vm.error)loadProgram();if(!vm.program.length||vm.error)return;running=true;$("runBtn").textContent="Ⅱ Pause";$("state").textContent="Running";$("state").className="status busy";runChunk();});
  $("stepBtn").addEventListener("click",()=>{if(!vm||vm.halted||vm.error)loadProgram();step();});
  $("resetBtn").addEventListener("click",loadProgram);
  $("source").addEventListener("input",()=>{persistDraft();loadProgram();if(vm.error){$("state").textContent="Syntax error";$("state").className="status error";}});
  $("stdin").addEventListener("input",()=>{if(vm&&vm.steps===0)loadProgram();});
  $("sampleBtn").addEventListener("click",()=>{$("source").value=SAMPLE;filename="example.beep";$("filename").textContent=filename;persistDraft();loadProgram();});
  $("clearBtn").addEventListener("click",()=>{$("source").value="";filename="untitled.beep";$("filename").textContent=filename;persistDraft();loadProgram();});
  $("newBtn").addEventListener("click",()=>{if($("source").value.trim()&&!confirm("Start a new file? Unsaved changes will be lost."))return;$("source").value="";filename="untitled.beep";$("filename").textContent=filename;persistDraft();loadProgram();});
  $("openBtn").addEventListener("click",()=>$("fileInput").click());
  $("fileInput").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;$("source").value=await f.text();filename=f.name;$("filename").textContent=filename;persistDraft();loadProgram();e.target.value="";});
  $("saveBtn").addEventListener("click",()=>{const blob=new Blob([$("source").value],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename.endsWith(".beep")?filename:filename+".beep";a.click();URL.revokeObjectURL(url);});
  $("copyOutput").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("output").textContent);showDiagnostic("Output copied to clipboard.","success");}catch{showDiagnostic("Clipboard access is unavailable in this browser.","error");}});
  window.addEventListener("keydown",e=>{if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k==="enter"){e.preventDefault();$("runBtn").click();}else if(k==="s"){e.preventDefault();$("saveBtn").click();}else if(k==="o"){e.preventDefault();$("openBtn").click();}});
  window.addEventListener("beforeunload",persistDraft);
  if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
  restoreDraft();loadProgram();
})();
