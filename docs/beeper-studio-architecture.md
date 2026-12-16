# Beeper Studio and Beeper v4 portability architecture

Status: proposal / foundation document. This document does not change the v3 instruction semantics.

## Goals

- Keep Beeper a low-level, explicitly memory-managed language.
- Preserve existing v3 .beep programs and their behavior.
- Write Beeper Studio's editor, file manager, interpreter, compiler front-end, diagnostics, and debugger logic in Beeper.
- Run the same portable Beeper source on Windows, Linux, macOS, Android, iOS/iPadOS, and modern web browsers wherever it uses the portable system interface.
- Keep platform-specific code small and limited to the virtual machine and host-service adapter.

## Compatibility rule

The existing v3 ISA remains exactly as documented in README.md. All 16 existing four-bit tokens retain their v3 meanings.

Do not silently repurpose the v3 beep no-op. Existing source may rely on it.

A versioned v4 source mode may use an escape encoding for extended instructions. The version marker must be explicit and must never be inferred from the presence of a token. The exact source marker, token encoding, and binary/container format are pending a formal ISA proposal and tests.

## Runtime architecture

1. Beeper source — versioned .beep text.
2. Beeper VM — executes the defined Beeper instruction set with explicit byte-width, pointer, overflow, and error semantics.
3. Portable system interface (PSI) — a small, documented set of system calls for standard input/output, file operations, terminal capabilities, clocks, memory pages, and process/task services where permitted.
4. Host adapters — map PSI calls to each operating system or browser sandbox.
5. Beeper Studio — Beeper source implementing the editor, project/file browser, interpreter controls, diagnostics, help, and debugger UI.

The VM and host adapters are platform-specific runtime components. The IDE's application logic is Beeper source. A platform may require a thin native application shell to package the VM and expose permitted UI/file-picker services; this shell must not contain the IDE's editor or compiler logic.

## Portability profiles

- Core profile: deterministic computation, memory model, and standard streams. This should be identical on all platforms.
- Filesystem profile: read/write files through user-granted locations. Browser and mobile runtimes must obey sandbox and permission rules.
- Terminal profile: text terminal where available; browser/mobile may provide a terminal-like view.
- Process profile: optional and restricted. Arbitrary native process launching is not assumed available on iOS or browsers.
- Native binary profile: compilation to host executables is optional and platform/architecture-specific. Portable VM bytecode is the common distribution target.

## Low-level language principles

- Explicit memory and pointer operations.
- Fixed-width integer semantics.
- Explicit system calls rather than hidden language magic.
- No mandatory garbage collector, classes, objects, or automatic resource management.
- A documented calling convention, memory model, ABI, and binary format.
- No silent platform-dependent behavior in the portable core.

## Security and sandboxing

- File access is limited to paths or handles granted by the host.
- Process execution is disabled unless the host explicitly supports and permits it.
- VM memory and instruction limits are configurable by the host.
- System calls return explicit status codes; errors are not silently swallowed.
- Browser and mobile builds must not claim capabilities blocked by their platform.

## Development milestones

1. ISA and compatibility specification: formalize v3 behavior and design v4 extension encoding without changing v3.
2. Reference VM: implement and test the v3 core, then the v4 extension mechanism.
3. Portable system interface: specify file, console, and memory calls with capability detection.
4. Host adapters: Linux and Windows first for rapid testing; then macOS, web, Android, and iOS.
5. Beeper Studio core: implement a line-oriented editor, file/project management, run controls, and diagnostics in Beeper.
6. Debugger and richer UI: breakpoints, step execution, memory/tape inspection, syntax/token help, and platform-appropriate UI.
7. Conformance suite: run identical test programs on every supported runtime and verify matching outputs and system-call behavior.

## Acceptance criteria

- All documented v3 programs retain their existing behavior.
- A single portable test suite passes on every supported runtime.
- A .beep project can be opened, edited, saved, and run using the platform's permitted file-access mechanism.
- Unsupported platform capabilities return explicit errors and are documented.
- Beeper Studio's editor and language-tooling logic are authored in .beep, not in a high-level substitute language.
