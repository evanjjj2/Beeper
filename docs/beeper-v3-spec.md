# Beeper v3 language specification

Status: compatibility specification draft. Statements marked **documented** are taken from the v3 README. Anything marked **unspecified** must be measured against the existing compiler before a VM treats it as guaranteed behavior.

## 1. Scope and compatibility

This document describes the v3 language only. It does not add instructions or change any existing token. In v3, all 16 four-character tokens keep the meanings in the README, including `beep` as a no-op.

A future version must be selected explicitly. A v4 parser must not reinterpret a v3 program based on the presence of a token.

## 2. Source and instructions

- **Documented:** An instruction is exactly four letters, drawn from the positions and cases in `B/b E/e E/e P/p`.
- **Documented:** Uppercase represents bit 1 and lowercase represents bit 0. The four case bits identify one of 16 opcodes.
- **Observed in repository source:** Existing `.beep` modules contain spaces, indentation, and line breaks between tokens.
- **Unspecified:** Whether all whitespace is ignored identically, whether comments are supported, how non-token characters are handled, and whether malformed/truncated tokens are rejected or ignored.
- **Unspecified:** Whether the compiler accepts adjacent tokens without whitespace. Do not rely on this until tested.

For portable source, write complete four-letter tokens separated by whitespace. Do not put comments or other characters in source intended for the current v3 compiler unless its behavior has been verified.

## 3. Machine model

- **Documented:** The current cell is a byte-sized value. Increment and decrement wrap in the range 0–255.
- **Documented:** The decimal output operation prints the current cell as an unsigned decimal value in the range 0–255.
- **Documented:** The input operation reads one byte from standard input and stores zero on EOF.
- **Documented:** There is a global one-byte clip register used by copy and paste.
- **Unspecified:** Initial cell values, initial pointer position, tape length, pointer width, pointer bounds, and behavior when moving outside the tape.
- **Unspecified:** Whether the clip register has a defined initial value.
- **Unspecified:** Whether memory is zero-initialized and whether the tape is contiguous.

A VM must not silently invent portable guarantees for unspecified machine state. The reference VM proposal should choose explicit safe defaults, but label those choices as VM profile rules rather than historical v3 guarantees until checked against the compiler.

## 4. Instruction set

| Token | Opcode | Documented behavior |
|---|---:|---|
| `BEEP` | 15 | Increment current cell by 1, wrapping 255 to 0. |
| `BEEp` | 14 | Decrement current cell by 1, wrapping 0 to 255. |
| `BEeP` | 13 | Add 10 to current cell. |
| `BEep` | 12 | Subtract 10 from current cell. |
| `BeEP` | 11 | Move data pointer right by one cell. |
| `BeEp` | 10 | Move data pointer left by one cell. |
| `BeeP` | 9 | Write current cell as an ASCII character. |
| `Beep` | 8 | Write current cell as unsigned decimal text. |
| `bEEP` | 7 | Read one byte from stdin; store zero on EOF. |
| `bEEp` | 6 | Loop start: while current cell is nonzero. |
| `bEeP` | 5 | Loop end: if current cell is nonzero, jump back to matching loop start. |
| `bEep` | 4 | Set current cell to zero. |
| `beEP` | 3 | Copy current cell to the global one-byte clip register. |
| `beEp` | 2 | Copy the global clip register into current cell. |
| `beeP` | 1 | If current cell is zero, skip the next instruction. |
| `beep` | 0 | No operation. |

The README describes loop behavior in terms of matching start/end instructions. It does not specify malformed-loop handling, so that behavior remains unspecified.

## 5. Input and output

- ASCII output writes the current byte as a character.
- Decimal output writes the unsigned decimal representation of the current byte.
- Input reads one byte from standard input; EOF is represented as zero.

**Unspecified:** Whether decimal output appends a newline or separator, whether output is buffered, whether input is byte-oriented for all host encodings, and how I/O errors other than EOF are represented.

## 6. Control flow

- A loop-start instruction skips to after its matching loop-end when the current cell is zero.
- A loop-end instruction jumps to its matching loop-start when the current cell is nonzero.
- The conditional-skip instruction skips one instruction when the current cell is zero.

**Unspecified:** Whether “skip one instruction” means one decoded token or four source characters in malformed input; whether skipped instructions are validated; and the error behavior for unmatched loop delimiters.

## 7. Shell and compiler are separate from the language

The README documents these shell controls:

- `beep beep`: show help and the opcode list.
- `@`: compile buffered code to a Linux x86_64 executable named `a.out`.
- `$`: compile buffered code to a Windows x86_64 executable named `a.exe`.
- `!`: exit the shell.

These are shell commands, not v3 instructions. The shell's buffering, editing, file-loading, and error-reporting behavior is not specified here.

## 8. Required compatibility experiments

Before declaring a VM fully v3-compatible, run the existing compiler and record results for:

1. Initial cell value and initial pointer location.
2. Tape size and pointer behavior at both boundaries.
3. Cell wrapping for increment, decrement, add-10, and subtract-10.
4. Copy/paste initial clip value and persistence across pointer movement.
5. Input byte values, EOF, and non-ASCII bytes.
6. Decimal output formatting and newline behavior.
7. ASCII output for bytes 0, 10, 13, 127, and 255.
8. Nested loops, zero-entry loops, and unmatched loop delimiters.
9. Conditional skip at end of source and with a loop instruction as the skipped token.
10. Whitespace variants, adjacent tokens, invalid characters, and incomplete tokens.
11. Whether runtime errors terminate execution, report a diagnostic, or continue.

Record the compiler version, host OS/architecture, exact source, exact input bytes, exit status, and output bytes for every experiment.

## 9. VM conformance rule

The VM must preserve every documented v3 opcode meaning. Until the experiments above settle an unspecified behavior, expose it as an explicit VM profile choice or report it as unverified. Do not present an assumption as a fact about the original compiler.
