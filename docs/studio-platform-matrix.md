# Beeper Studio platform delivery matrix

Status: implementation tracker. A checked box means code exists and has been exercised on that platform; a design note or a CI configuration alone is not a completed port.

| Target | Current state | Remaining work |
|---|---|---|
| Web | Browser preview; PWA manifest, offline cache, and draft persistence committed | Verify deployment and offline install on real browsers; complete browser-hosted PSI |
| Linux | C99 reference VM source and CI build/test target | Ship release binaries; connect VM to Studio host adapter |
| Windows | C99 reference VM source and CI build/test target | Verify Windows CI; ship signed/packaged app |
| macOS | C99 reference VM source and CI build/test target | Verify macOS CI; package and test app bundle |
| Android | Not packaged | Native shell, file picker/SAF adapter, lifecycle and device testing |
| iOS/iPadOS | Not packaged | Native shell, document picker/security-scoped access, App Store-compatible execution model and device testing |

## Architecture boundary

The same Beeper VM core and portable bytecode should be used wherever possible. A small host adapter supplies permitted file, console, clock, and UI bridge services. Platform shells are not allowed to reimplement the Beeper parser, editor logic, debugger, or project model.

## Release gates

1. Freeze and test v4 source/bytecode formats.
2. Implement a single VM API and capability interface.
3. Make Studio editor/project/debugger core run as Beeper code.
4. Verify Linux, Windows, macOS, web, Android, and iOS adapters against identical core tests.
5. Package, install, upgrade, and uninstall on real devices/OS versions.
6. Publish a support matrix that distinguishes tested features from unsupported sandbox capabilities.
