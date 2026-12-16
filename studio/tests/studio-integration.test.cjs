const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class FakeElement {
  constructor() {
    this.value = "";
    this.textContent = "";
    this.className = "";
    this.disabled = false;
    this.innerHTML = "";
    this.listeners = {};
    this.children = [];
    this.files = [];
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  dispatch(name, event = {}) { if (this.listeners[name]) this.listeners[name]({ target: this, ...event }); }
  click() { this.dispatch("click"); }
  append(...items) { this.children.push(...items); }
}

function bootStudio() {
  const ids = [
    "source", "stdin", "state", "newBtn", "openBtn", "saveBtn", "fileInput",
    "filename", "languageVersion", "versionNote", "tokenCount", "runBtn",
    "stepBtn", "resetBtn", "sampleBtn", "clearBtn", "pc", "ptr", "cell",
    "steps", "output", "memory", "diagnostic", "copyOutput"
  ];
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement()]));
  elements.source.value = "bEep BEEP Beep";
  const document = {
    getElementById: id => elements[id],
    createElement: () => new FakeElement(),
    createTextNode: text => ({ textContent: String(text) })
  };
  const context = {
    document,
    navigator: {},
    location: { protocol: "file:" },
    localStorage: { getItem: () => null, setItem: () => {} },
    TextEncoder,
    TextDecoder,
    Uint8Array,
    setTimeout,
    clearTimeout,
    confirm: () => true,
    URL: { createObjectURL: () => "", revokeObjectURL: () => {} },
    Blob,
    console
  };
  context.window = context;
  context.addEventListener = () => {};
  vm.createContext(context);
  const root = path.join(__dirname, "..");
  vm.runInContext(fs.readFileSync(path.join(root, "vm-core.js"), "utf8"), context);
  vm.runInContext(fs.readFileSync(path.join(root, "app.js"), "utf8"), context);
  return elements;
}

test("Studio steps and displays output using the shared VM core", () => {
  const ui = bootStudio();
  assert.equal(ui.languageVersion.textContent, "3");
  ui.stepBtn.click();
  ui.stepBtn.click();
  ui.stepBtn.click();
  assert.equal(ui.cell.textContent, 1);
  assert.equal(ui.output.textContent, "1");
  assert.equal(ui.state.textContent, "Finished");
});

test("Studio runs explicitly marked v4 programs through the shared VM core", () => {
  const ui = bootStudio();
  ui.source.value = "BEEPER/4\nBEEP beep beEP";
  ui.source.dispatch("input");
  ui.runBtn.click();
  assert.equal(ui.languageVersion.textContent, "4");
  assert.equal(ui.cell.textContent, 1);
  assert.equal(ui.state.textContent, "Finished");
});
