(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const TAPE_SIZE = 30000;
  const MAX_STEPS = 1000000;
  const STORAGE_KEY = "beeper-studio-draft-v1";
  let parsed = null, vm = null, filename = "untitled.beep", running = false, runTimer = null;

  function persistDraft() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ source: $("source").value, filename })); } catch (_) {}
  }
  function restoreDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved.source === "string") {
        $("source").value = saved.source;
        filename = typeof saved.filename === "string" ? saved.filename : "untitled.beep";
        $("filename").textContent = filename;
      }
    } catch (_) {}
  }
  function stopRun() {
    running = false;
    if (runTimer) clearTimeout(runTimer);
    runTimer = null;
    $("runBtn").textContent = "▶ Run";
  }
  function showDiagnostic(message, kind="") {
    const el = $("diagnostic");
    el.textContent = message;
    el.className = "message " + kind;
  }
  function outputText() {
    return vm ? new TextDecoder().decode(new Uint8Array(vm.outputBytes)) : "";
  }
  function current() { return vm ? vm.tape[vm.ptr] : 0; }
  function render() {
    if (!vm) return;
    const instructions = parsed ? parsed.instructions : [];
    $("pc").textContent = Math.min(vm.pc, instructions.length) + " / " + instructions.length;
    $("ptr").textContent = vm.ptr;
    $("cell").textContent = current();
    $("steps").textContent = vm.steps.toLocaleString();
    $("output").textContent = outputText();
    $("tokenCount").textContent = instructions.length + (instructions.length === 1 ? " instruction" : " instructions");
    $("languageVersion").textContent = String(vm.version || 3);
    $("versionNote").textContent = vm.version === 4 ? "Experimental extensions" : "Reference VM";
    const start = Math.max(0, Math.min(TAPE_SIZE - 8, vm.ptr - 3));
    $("memory").innerHTML = "";
    for (let n = start; n < start + 8; n++) {
      const item = document.createElement("div");
      item.className = "cell" + (n === vm.ptr ? " active" : "");
      const small = document.createElement("small");
      small.textContent = n;
      item.append(small, document.createTextNode(vm.tape[n]));
      $("memory").append(item);
    }
    if (vm.error) {
      showDiagnostic(vm.error, "error");
      $("state").textContent = "Error";
      $("state").className = "status error";
    } else if (vm.yielded) {
      showDiagnostic("Program yielded. Press Run or Step to continue.", "success");
      $("state").textContent = "Yielded";
      $("state").className = "status";
    } else if (vm.halted) {
      showDiagnostic("Program finished. " + vm.steps + " instruction steps executed.", "success");
      $("state").textContent = "Finished";
      $("state").className = "status";
    } else {
      showDiagnostic("Ready. Use Run or Step to execute.");
      $("state").textContent = running ? "Running" : "Ready";
      $("state").className = running ? "status busy" : "status";
    }
    $("stepBtn").disabled = vm.halted || !!vm.error;
  }
  function loadProgram() {
    stopRun();
    try {
      parsed = window.BeeperVMCore.parse($("source").value);
      vm = window.BeeperVMCore.createMachine(parsed, {
        tapeSize: TAPE_SIZE,
        maxSteps: MAX_STEPS,
        input: $("stdin").value
      });
      showDiagnostic("Parsed " + parsed.instructions.length + " instructions successfully.", "success");
      render();
    } catch (e) {
      parsed = { version: 3, instructions: [], pairs: new Map() };
      vm = window.BeeperVMCore.createMachine(parsed, { tapeSize: TAPE_SIZE, maxSteps: MAX_STEPS });
      vm.error = e.message;
      vm.halted = true;
      render();
    }
  }
  function executeOne() {
    if (!vm || vm.halted || vm.error) return false;
    vm.yielded = false;
    return window.BeeperVMCore.step(vm);
  }
  function step() {
    if (!vm || vm.halted || vm.error) return;
    try {
      executeOne();
      render();
    } catch (e) {
      vm.error = e.message;
      vm.halted = true;
      stopRun();
      render();
    }
  }
  function runChunk() {
    if (!running) return;
    try {
      let count = 0;
      while (count++ < 250 && !vm.halted && !vm.error && !vm.yielded) {
        window.BeeperVMCore.step(vm);
      }
      render();
      if (vm.halted || vm.error || vm.yielded) stopRun();
      else runTimer = setTimeout(runChunk, 0);
    } catch (e) {
      vm.error = e.message;
      vm.halted = true;
      stopRun();
      render();
    }
  }

  $("runBtn").addEventListener("click", () => {
    if (running) { stopRun(); render(); return; }
    if (!vm || vm.halted || vm.error) loadProgram();
    if (!parsed || !parsed.instructions.length || vm.error) return;
    vm.yielded = false;
    running = true;
    $("runBtn").textContent = "Ⅱ Pause";
    $("state").textContent = "Running";
    $("state").className = "status busy";
    runChunk();
  });
  $("stepBtn").addEventListener("click", () => {
    if (!vm || vm.halted || vm.error) loadProgram();
    step();
  });
  $("resetBtn").addEventListener("click", loadProgram);
  $("source").addEventListener("input", () => {
    stopRun();
    persistDraft();
    loadProgram();
    if (vm && vm.error) {
      $("state").textContent = "Syntax error";
      $("state").className = "status error";
    }
  });
  $("stdin").addEventListener("input", () => {
    if (vm && vm.steps === 0) loadProgram();
  });
  $("sampleBtn").addEventListener("click", () => {
    $("source").value = "bEep BEEP Beep";
    filename = "example.beep";
    $("filename").textContent = filename;
    persistDraft();
    loadProgram();
  });
  $("clearBtn").addEventListener("click", () => {
    $("source").value = "";
    filename = "untitled.beep";
    $("filename").textContent = filename;
    persistDraft();
    loadProgram();
  });
  $("newBtn").addEventListener("click", () => {
    if ($("source").value.trim() && !confirm("Start a new file? Unsaved changes will be lost.")) return;
    $("source").value = "";
    filename = "untitled.beep";
    $("filename").textContent = filename;
    persistDraft();
    loadProgram();
  });
  $("openBtn").addEventListener("click", () => $("fileInput").click());
  $("fileInput").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    $("source").value = await file.text();
    filename = file.name;
    $("filename").textContent = filename;
    persistDraft();
    loadProgram();
    e.target.value = "";
  });
  $("saveBtn").addEventListener("click", () => {
    const blob = new Blob([$("source").value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.endsWith(".beep") ? filename : filename + ".beep";
    link.click();
    URL.revokeObjectURL(url);
  });
  $("copyOutput").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("output").textContent);
      showDiagnostic("Output copied to clipboard.", "success");
    } catch (_) {
      showDiagnostic("Clipboard access is unavailable in this browser.", "error");
    }
  });
  window.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    if (key === "enter") { e.preventDefault(); $("runBtn").click(); }
    else if (key === "s") { e.preventDefault(); $("saveBtn").click(); }
    else if (key === "o") { e.preventDefault(); $("openBtn").click(); }
  });
  window.addEventListener("beforeunload", persistDraft);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  restoreDraft();
  loadProgram();
})();