# Beeper v3 conformance test plan

These are small source-level probes for comparison with the existing v3 compiler. They are not yet an automated test runner. Capture raw stdout bytes and exit status when running each probe.

Each source file uses whitespace-separated four-letter tokens.

## T01 — increment and decimal output

```
BEEP Beep
```

Expected documented effect: cell becomes 1; decimal output represents the unsigned value 1. Whether a newline is appended is not specified.

## T02 — decrement wraps

```
BEEp Beep
```

Probe: determine the initial cell value, then observe decrement behavior. The documented wrap rule says decrementing zero produces 255, but the initial value must first be established.

## T03 — reset

```
BEEP bEep Beep
```

Expected documented effect: reset the current cell to zero; decimal output represents zero.

## T04 — no-op remains a no-op

```
BEEP beep Beep
```

Expected documented effect: the no-op does not change the cell; decimal output represents one.

## T05 — one-iteration loop

```
BEEP bEEp BEEp bEeP Beep
```

Expected documented effect: loop body decrements the cell from one to zero; decimal output represents zero.

## T06 — zero-cell conditional skip

```
bEep beeP BEEP Beep
```

Expected documented effect: reset cell to zero, skip the following increment, then output zero.

## T07 — copy and paste

```
BEEP beEP BEEp beEp Beep
```

Expected documented effect: copy value one, decrement current cell to zero, paste saved value one, output one.

## T08 — EOF input

```
bEEP Beep
```

Run with stdin already at EOF. Expected documented effect: cell is set to zero, then decimal output represents zero.

## Notes

- The exact initial state and output formatting still need to be measured.
- Add tests for nested loops, pointer boundaries, invalid source, and byte values after the baseline runtime behavior has been recorded.
