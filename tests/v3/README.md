# Beeper v3 conformance test plan

These are source-level probes for comparison with the existing v3 compiler. They are not yet an automated test runner. Capture raw stdout bytes and exit status when running each probe.

All tests that depend on a starting value explicitly reset the current cell first.

## T01 — increment and decimal output

```
bEep BEEP Beep
```

Expected documented effect: reset to zero, increment to one, then print unsigned decimal 1.

## T02 — decrement wraps

```
bEep BEEp Beep
```

Expected documented effect: reset to zero, decrement wraps to 255, then print unsigned decimal 255.

## T03 — reset

```
BEEP bEep Beep
```

Expected documented effect: reset the current cell to zero; decimal output represents zero.

## T04 — no-op remains a no-op

```
bEep BEEP beep Beep
```

Expected documented effect: the no-op does not change the cell; decimal output represents one.

## T05 — one-iteration loop

```
bEep BEEP bEEp BEEp bEeP Beep
```

Expected documented effect: loop body decrements the cell from one to zero; decimal output represents zero.

## T06 — zero-cell conditional skip

```
bEep beeP BEEP Beep
```

Expected documented effect: reset cell to zero, skip the following increment, then output zero.

## T07 — copy and paste

```
bEep BEEP beEP BEEp beEp Beep
```

Expected documented effect: copy value one, decrement current cell to zero, paste saved value one, output one.

## T08 — EOF input

```
bEEP Beep
```

Run with stdin already at EOF. Expected documented effect: cell is set to zero, then decimal output represents zero.

## Notes

- Decimal output newline/separator behavior is not specified.
- Add tests for nested loops, pointer boundaries, invalid source, and byte values after baseline behavior has been recorded.
- The initial clip-register value is not assumed; T07 writes it before reading it.
