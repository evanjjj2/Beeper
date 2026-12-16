# Beeper Studio (early browser preview)

This is the first usable Studio interface, hosted as a static web app. Open `index.html` in a modern browser or publish the `studio/` directory with GitHub Pages.

## Included

- Beeper v3 and explicitly marked experimental v4 source editor with token count
- Strict four-character, case-sensitive token parser
- Shared JavaScript VM core used directly by the browser app and automated Node tests
- Run, pause, single-step, and reset controls
- Standard-input text field
- ASCII and decimal output panel
- 30,000-cell memory tape view
- Open local `.beep` / text files and save source as `.beep`
- Matched-loop validation and source line/column diagnostics
- One-million-instruction execution limit
- Explicit `BEEPER/4` header support for experimental HALT, YIELD, SYS, and TRAP extensions

## Reference VM profile

The repository's v3 README documents byte cells and the 16 opcode meanings, but does not define several machine details. This browser preview makes these explicit choices:

- 30,000 zero-initialized byte cells
- Data pointer starts at cell 0
- Copy register starts at 0
- Moving outside the tape is a runtime error
- Whitespace is ignored between complete four-letter tokens
- Invalid or incomplete tokens and unmatched loops are parse errors
- Input is UTF-8 encoded; one input byte is consumed per `bEEP`; EOF stores 0
- Decimal output appends digits only, with no automatic separator or newline
- `beeP` skips exactly one decoded instruction
- Execution stops after 1,000,000 executed instructions

These are Studio preview profile rules pending comparison with the original `beeper.com` compiler. The preview does not alter the v3 ISA and keeps `beep` as a no-op.

## Browser app features

- Installable as a Progressive Web App (PWA) in browsers that support installation
- Core interface assets, including the shared VM core, are cached for offline relaunch after the first successful visit
- Draft source and filename are saved in browser local storage on edits
- Keyboard shortcuts: Ctrl/Cmd+Enter runs, Ctrl/Cmd+S saves, and Ctrl/Cmd+O opens

## Native mobile preview builds

The repository includes a Capacitor host configuration. The manual workflow at [`.github/workflows/native-packages.yml`](../.github/workflows/native-packages.yml) generates an Android debug APK and an unsigned iOS Simulator app from the same `studio/` web app. These are preview/test builds, not signed store releases. Run the workflow manually from the GitHub Actions tab; it does not run on every push.

## Tests

Run the shared VM unit tests with Node.js 22 or later:

```sh
node --test studio/tests/*.test.cjs
```

The cross-platform GitHub Actions workflow also runs these tests before building the C reference VM. Both test and Pages deployment workflows are manual-only to avoid notification spam.

## Current limitations

This is a browser-hosted reference interpreter and editor, not yet the complete cross-platform native Studio. The editor now runs through the same shared JavaScript VM core as the automated tests, rather than maintaining a second interpreter in the UI. The browser preview can parse and execute the experimental v4 control extensions; v4 SYS deliberately reports that no host adapter is installed. The portable system interface is still a draft, and filesystem, terminal, clock, and process services are not wired. It does not yet compile native executables or provide a multi-file project workspace. Browser file access is user-initiated through Open and Save. The IDE logic is still JavaScript; moving more Studio tooling into Beeper depends on specifying and implementing the required v4 file, memory, and host-service operations.

## Publish with GitHub Pages

In the repository settings, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, and save. The workflow in `.github/workflows/pages.yml` then deploys the contents of this directory to the site root. The expected URL is `https://evanjjj2.github.io/Beeper/` once Pages is enabled and the deployment succeeds. The workflow cannot enable Pages itself because the connected GitHub permission does not include repository Pages administration.
