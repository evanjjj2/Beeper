# Beeper v3 reference VM

This directory contains a portable C99 development runtime for the documented v3 instruction set.

## Build

Linux / macOS with a C compiler:

```sh
cc -std=c99 -O2 -Wall -Wextra -pedantic vm/beeper_vm.c -o beeper-vm
```

Windows with MinGW-w64:

```sh
gcc -std=c99 -O2 -Wall -Wextra -pedantic vm/beeper_vm.c -o beeper-vm.exe
```

## Run

```sh
./beeper-vm program.beep
```

The default execution budget is 100,000,000 instructions. Set another positive limit with:

```sh
./beeper-vm --steps 5000000 program.beep
```

## Current VM profile choices

These choices make the prototype deterministic and safe, but are **not yet verified as historical behavior of the original `beeper.com` compiler**:

- 30,000 zero-initialized byte cells.
- Data pointer begins at cell zero.
- Clip register begins at zero.
- Moving outside the tape is a runtime error.
- Source consists of four-character tokens separated by optional ASCII whitespace. Other characters and incomplete tokens are errors.
- Loop delimiters are matched before execution; unmatched delimiters are errors.
- Decimal output has no automatic newline.
- A zero-cell conditional skip skips one decoded instruction.
- A finite default instruction budget prevents accidental infinite runs.

Cell arithmetic wraps modulo 256, input reads one byte and stores zero at EOF, and the 16 opcode meanings follow the v3 README.

## Important limitations

- This is a command-line reference VM, not Beeper Studio yet.
- The C file is a host runtime component. The planned Studio editor, project tools, diagnostics, and debugger logic remain intended to be authored in Beeper.
- No v4 instructions, file APIs, GUI APIs, or platform-specific syscalls are implemented.
- Run the conformance probes in `tests/v3/README.md` against both this VM and the original compiler before claiming full compatibility.
