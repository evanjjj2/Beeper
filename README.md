# Beeper (v3)

![Language](https://shields.io)

Beeper (`.beep`) is a 4-bit case-encoded programming language with zero external runtime dependencies. It includes an interactive shell (`./beeper.com`) and compiles `.beep` source code directly into standalone Linux x86_64 (`a.out`) and Windows x86_64 (`a.exe`) executables.

## Beeper Studio (early preview)\n\nA browser-based editor and v3 reference runner is available in [`studio/`](studio/). See [`studio/README.md`](studio/README.md) for features, the explicit VM profile, and setup.\n\n## Project status\n\n- [Beeper Studio browser preview](studio/) — editor, v3 reference runner, stepping, memory inspection, local file open/save, autosaved drafts, and installable/offline PWA support.\n- [C99 reference VM](vm/) — portable command-line implementation of the documented v3 instruction set.\n- [v3 conformance probes](tests/v3/) — automated tests for arithmetic, loops, pointer movement, clip register, input EOF, and no-op behavior.\n- [v4 + Portable System Interface draft](docs/beeper-v4-psi-draft.md) — proposed versioned extension scheme; not implemented yet.\n- [Platform delivery matrix](docs/studio-platform-matrix.md) — distinguishes existing code from uncompleted native ports.\n\nThe full six-platform Studio is **not finished yet**. The web preview and VM are prototypes; native desktop/mobile shells and Beeper-authored IDE logic remain future work.\n\n## Quick Start

Run the shell and compiler:
```bash
chmod +x beeper.com
./beeper.com
```

Shell commands:
- `beep beep` - show all 16 opcodes and controls
- `@` - compile buffered code to a Linux x86_64 binary (`a.out`)
- `$` - compile buffered code to a Windows x86_64 binary (`a.exe`)
- `!` - exit

## Snake (`snake.beep`)

Play the terminal Snake game included in the repo:
```bash
./play_snake
```

Controls:
- `a` / `d` - move left / right
- `q` - quit game (`!` to exit `./beeper.com`)

## Opcodes

Every instruction is 4 letters (`B/b`, `E/e`, `E/e`, `P/p`), where uppercase = `1` and lowercase = `0`:

| Token | Bits | Opcode | Action |
| :--- | :---: | :---: | :--- |
| `BEEP` | `1111` | `15` | Increment current cell (`+1`, wraps `0-255`) |
| `BEEp` | `1110` | `14` | Decrement current cell (`-1`, wraps `0-255`) |
| `BEeP` | `1101` | `13` | Add 10 to current cell (`+10`) |
| `BEep` | `1100` | `12` | Subtract 10 from current cell (`-10`) |
| `BeEP` | `1011` | `11` | Move pointer right (`>`) |
| `BeEp` | `1010` | `10` | Move pointer left (`<`) |
| `BeeP` | `1001` | `9` | Print current cell as ASCII character |
| `Beep` | `1000` | `8` | Print current cell as unsigned decimal (`0-255`) |
| `bEEP` | `0111` | `7` | Read 1 byte from `stdin` (`0` on EOF) |
| `bEEp` | `0110` | `6` | Loop start (`while (*ptr != 0)`) |
| `bEeP` | `0101` | `5` | Loop end (`if (*ptr != 0)` jump back to `bEEp`) |
| `bEep` | `0100` | `4` | Reset current cell to `0` |
| `beEP` | `0011` | `3` | Copy current cell into global 1-byte `clip` register |
| `beEp` | `0010` | `2` | Paste global `clip` register into current cell |
| `beeP` | `0001` | `1` | Skip next instruction if current cell is `0` |
| `beep` | `0000` | `0` | No-op (`beep beep` prints help in shell) |

## Files

- `beeper.com` - Beeper v3 shell and cross-OS compiler
- `beeper.beep` - Beeper source module
- `lib_strings.beep` - String library module
- `lib_pe_elf.beep` - PE32+ and ELF64 header module
- `snake.beep` - Terminal Snake game (`examples/snake.beep`)
- `play_snake` - Raw-mode terminal launcher for `snake.beep`
