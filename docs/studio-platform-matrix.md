# Beeper Studio platform delivery matrix

Status: implementation tracker. A checked box means code exists and has been exercised on that platform; a design note or CI configuration alone is not a completed port.

| Target | Current state | Remaining work |
|---|---|---|
| Web | Browser app with PWA manifest, offline cache, draft persistence, and an experimental JavaScript v4 extension decoder | Verify deployment and install on real browsers; run expanded VM tests; implement permission-aware PSI host integration |
| Linux | C99 reference VM source and cross-platform CI build/test target | Verify CI run; publish native desktop package and connect host adapter |
| Windows | C99 reference VM source and cross-platform CI build/test target | Verify CI run; publish native desktop package and connect host adapter |
| macOS | C99 reference VM source and cross-platform CI build/test target | Verify CI run; publish native desktop package and connect host adapter |
| Android | Capacitor host configuration and manual debug-APK workflow | Run workflow; test APK on physical devices; configure signed release |
| iOS/iPadOS | Capacitor host configuration and manual unsigned Simulator build workflow | Run workflow; test on devices; configure signing and App Store distribution |

## What is shared

- Studio editor and user interface assets are shared from `studio/`.
- The Beeper v3 reference VM core is shared between browser execution and automated unit tests.
- The native mobile shells host the same Studio web app; they do not implement a separate language runtime.
- The C VM remains a development command-line runtime until connected to the Studio host interface.

## Release gates

1. Run the VM and Studio test workflows and retain successful logs.
2. Verify PWA install and offline behavior in supported desktop and mobile browsers.
3. Generate and install Android and iOS preview builds.
4. Complete the v4 source/extension conformance suite, then freeze source, bytecode, and PSI contracts.
5. Move editor/project/debugger logic into Beeper source and use a small host adapter for OS services.
6. Add native desktop packaging and verify all six platform adapters against identical conformance tests.
7. Publish a support matrix that distinguishes tested features from unsupported sandbox capabilities.

## Experimental v4 milestone

The browser reference VM now parses the explicit `BEEPER/4` header and prototypes SYS, YIELD, HALT, and TRAP extension decoding. The C VM remains v3-only, and no filesystem or terminal PSI services are wired to the browser yet. The added JavaScript tests are committed but still require a successful CI run before being marked verified.
