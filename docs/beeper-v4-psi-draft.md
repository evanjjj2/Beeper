# Beeper v4 and Portable System Interface (PSI) — design draft

Status: experimental implementation milestone. The browser reference VM now recognizes the explicit v4 header and prototype extension IDs 1–4. This is not a frozen ABI: the C VM, PSI service catalog, and host adapters do not yet implement v4. Nothing here changes the v3 instruction set.

## 1. Compatibility and source selection

- A source file is v3 unless it begins with the exact first-line marker `BEEPER/4`.
- In v3, all sixteen existing four-letter tokens keep their documented meanings. In particular, `beep` remains a no-op.
- In v4 only, opcode zero (`beep`) is an extension escape. It is followed by one four-letter token that selects an extension operation. This interpretation is enabled only by the explicit v4 marker.
- Extension operands are encoded as ordinary four-bit tokens. Two operand tokens form one byte: first token is the high nibble, second token is the low nibble. Operand tokens are consumed as data, not executed as instructions.
- A v4 parser rejects a truncated escape, unknown extension ID, missing operand, or malformed header before execution.
- A compiler must never silently upgrade a v3 file.

## 2. Machine model

The v4 portable core adopts explicit deterministic defaults:
- 8-bit unsigned cells, arithmetic modulo 256.
- A linear 30,000-byte data tape, initially zeroed.
- Data pointer starts at offset zero; out-of-range pointer movement is a runtime error.
- One-byte clip register, initially zero.
- Program counter indexes decoded instructions.
- Host services are unavailable unless the host advertises the corresponding capability.
- All host-service calls return a status code; failures do not silently become success.

These are v4 profile rules. They are not retroactive claims about the original v3 compiler.

## 3. Extension escape IDs (proposal)

The first token after the v4 escape selects one of sixteen extension slots. Initial assignments:

| ID | Name | Operand bytes | Purpose |
|---:|---|---:|---|
| 1 | SYS | 1 | Invoke PSI service number; arguments and result use the memory block at the current data pointer. |
| 2 | YIELD | 0 | Yield execution to the host scheduler; no implicit state changes. |
| 3 | HALT | 0 | Stop the current program successfully. |
| 4 | TRAP | 1 | Raise a program-defined trap code. |
| 5–15 | Reserved | — | Must fail as unknown until standardized. |

The JavaScript browser reference VM currently prototypes extension decoding for IDs 1–4. SYS delegates to an injected host callback; YIELD pauses the VM; HALT stops it; TRAP raises an error carrying its immediate code. These IDs remain provisional until the PSI catalog, C VM, conformance tests, and ABI review are complete.

## 4. SYS calling convention

The data pointer addresses a caller-owned argument block in VM memory. The first byte is the result/status byte. The SYS instruction's one-byte immediate selects the service. Each service defines exact offsets, lengths, and permitted memory ranges.

- Service IDs are stable and versioned.
- A service must validate every pointer and length before accessing guest memory.
- A host must reject paths or handles not granted by the user or embedding application.
- A service returns an explicit status in byte zero. Detailed error codes are standardized per service.
- The VM may impose resource limits and instruction budgets.

## 5. Initial PSI service groups (not yet assigned stable numeric IDs)

### Core
- Query runtime version and supported capability bits.
- Read one byte from standard input.
- Write a byte range to standard output or standard error.
- Query monotonic clock.
- Yield to scheduler.

### Filesystem
- Open a user-granted file or directory handle.
- Read and write byte ranges.
- Enumerate entries only within a granted directory.
- Close handles.
- No unrestricted filesystem root access.

### Terminal
- Query terminal dimensions and supported features.
- Write text/bytes and read input events.
- Terminal services may be unavailable on mobile or graphical-only hosts.

### Process and native compilation
- Optional and capability-gated.
- Not part of the portable core.
- Browser and iOS hosts may refuse process creation and native executable generation.
- Portable bytecode remains the cross-platform distribution format.

## 6. Bytecode container proposal

A portable executable container must include:
- Magic and format version.
- Required Beeper language version.
- Declared memory and execution limits.
- Required PSI capability bitmap.
- Code length and code bytes.
- Optional debug/source map section.
- Integrity check for accidental corruption.

The container must not embed host-native machine code as the only executable representation. Native compilation is an optional backend.

## 7. Required conformance tests before freezing v4

- Header recognition and v3 fallback rules.
- Extension escape decoding and truncated operands.
- Unknown extension rejection.
- SYS argument bounds and invalid handles.
- Capability absence and permission denial.
- File read/write behavior and EOF.
- Output byte fidelity, including NUL and non-ASCII bytes.
- Deterministic VM behavior under identical input.
- Step, memory, and handle limits.
- Identical core test vectors across every host adapter.

## 8. Experimental browser VM status

The Studio browser VM accepts the exact first-line marker `BEEPER/4`. Without that marker, source remains v3 and `beep` remains a no-op.

The current JavaScript reference implementation decodes the prototype escape form and supports:
- SYS with a one-byte service immediate, delegated to an injected host callback. The callback receives the service number, tape, current pointer, and VM object, and must return an unsigned 8-bit status.
- YIELD, which pauses a run so the host can resume it.
- HALT, which ends execution successfully.
- TRAP with a one-byte trap code, which stops execution with an explicit error.

This is an execution prototype, not a portable system interface. No filesystem, terminal, clock, or process service numbers are frozen or implemented. The C reference VM remains v3-only. Browser code must not claim file or process access until a permission-aware PSI adapter exists.

The browser test suite includes v3 compatibility and v4 extension decoding cases. These tests are committed, but must be run in CI before this prototype is treated as verified.
