---
title: "Electron App \"Is Damaged and Can't Be Opened\" on macOS Without a Developer ID"
subtitle: "Shipping an Electron app for Apple Silicon without a paid Apple account, my first build crashed on launch with \"different Team IDs\", and the fix for that left a bundle macOS calls damaged. Turning the hardened runtime off and signing ad-hoc with identity \"-\" fixed both."
date: 2026-12-09
unit: liveclaw
lang: en
translations:
  ko: /blog/ko/electron-app-is-damaged-on-macos/
description: "Why an unsigned electron-builder app crashes with \"different Team IDs\" or shows as \"damaged\" on macOS, and the ad-hoc signing config (identity \"-\") that fixes it."
---

[LiveClaw](/projects/liveclaw/) is an Electron app that puts a Live2D character on your desktop, and its GitHub releases include a `.dmg` for Apple Silicon Macs. I don't have a paid Apple Developer account, so the app can't be signed with a Developer ID or notarized. I expected the usual first-launch warning about an unidentified developer. Instead I got two different failures, one after the other, and the fix for the first one caused the second.

Everything below was rechecked for this post on macOS 27 (Apple Silicon) with electron-builder 26: I downloaded the old release and the fixed one, rebuilt the broken middle state locally, and ran `codesign` and `spctl` on all three.

## First build: it crashes before a window opens

The release then current (v1.1.0) didn't open at all. Starting the binary from a terminal shows why:

```
dyld[9794]: Library not loaded: @rpath/Electron Framework.framework/Electron Framework
  Referenced from: <…> /…/liveclaw.app/Contents/MacOS/liveclaw
  Reason: tried: '/…/liveclaw.app/Contents/Frameworks/Electron Framework.framework/Electron Framework'
  (code signature in <…> '/…/Electron Framework.framework/Versions/A/Electron Framework'
  not valid for use in process: mapping process and mapped file (non-platform) have different Team IDs)
```

This happens on every Mac, downloaded or not, because it's decided by the signature, not by Gatekeeper. `codesign -dv` on that build shows what electron-builder produced with no certificate available in CI:

```
Identifier=com.electron.app
CodeDirectory v=20500 size=433 flags=0x10002(adhoc,runtime) hashes=3+7 location=embedded
Signature=adhoc
TeamIdentifier=not set
```

`adhoc` means signed without any identity, and `runtime` means the hardened runtime is on; electron-builder enables it by default (`hardenedRuntime: true`). The hardened runtime brings library validation with it: the process may only load libraries signed by Apple or by the same team. An ad-hoc signature has no team, so the main binary can't load its own Electron Framework, and dyld stops at the first library. Electron's usual escape hatch is the `com.apple.security.cs.disable-library-validation` entitlement, and my entitlements file didn't have it.

The hardened runtime is only required for notarization, which I wasn't doing anyway, so I turned it off:

```yaml
mac:
  hardenedRuntime: false
  gatekeeperAssess: false
  identity: null
```

`gatekeeperAssess: false` just stops electron-builder from running its own Gatekeeper check after signing. `identity: null` is where the second problem came from.

## Second build: "damaged and can't be opened"

`identity: null` tells electron-builder to skip signing entirely. The build log says so:

```
• skipped macOS code signing  reason=identity explicitly is set to null
• arm64 requires signing, but identity is set to null and signing is being skipped
```

That second line is the hint. On Apple Silicon every executable needs a signature to run, so the linker already gives the Electron binary an ad-hoc signature when Electron is built. That signature covers only the binary itself. Renaming the app and adding resources never touches it, so the bundle ends up with a main executable whose seal doesn't match the bundle around it:

```
Identifier=Electron
CodeDirectory v=20400 size=392 flags=0x20002(adhoc,linker-signed) hashes=9+0 location=embedded
Info.plist=not bound
Sealed Resources=none
```

```
$ codesign --verify --deep --strict LiveClaw.app
LiveClaw.app: code has no resources but signature indicates they must be present
```

The tricky part is that this build runs fine on the machine that made it. Launched from `dist/`, it starts normally. The check that fails only happens when the app carries the quarantine flag, which a browser adds to anything it downloads. Gatekeeper then assesses it, finds a signature that doesn't verify, and instead of the unidentified-developer warning, macOS says the app "is damaged and can't be opened" and offers to move it to the Trash. `spctl` reports the same failure:

```
$ spctl -a -vvv -t exec LiveClaw.app          # identity: null
LiveClaw.app: code has no resources but signature indicates they must be present
```

## The fix: `identity: "-"`

`-` is codesign's name for an ad-hoc identity, and electron-builder passes it through. Instead of skipping signing, it now signs the whole bundle ad-hoc, inside out: helpers, frameworks, then the app, with the resources sealed. This is the config LiveClaw ships with ([`electron-builder.yml`](https://github.com/zeikar/liveclaw/blob/main/electron-builder.yml)):

```yaml
mac:
  # Ad-hoc signed (no Apple Developer cert): identity "-" seals the whole bundle so
  # codesign validates and arm64 runs it. Hardened runtime stays off so library
  # validation doesn't reject the Electron Framework.
  hardenedRuntime: false
  gatekeeperAssess: false
  identity: '-'
  notarize: false
```

The released build now verifies:

```
Identifier=dev.zeikar.liveclaw
CodeDirectory v=20400 size=428 flags=0x2(adhoc) hashes=3+7 location=embedded
Sealed Resources version=2 rules=13 files=12

$ codesign --verify --deep --strict --verbose=2 LiveClaw.app
LiveClaw.app: valid on disk
LiveClaw.app: satisfies its Designated Requirement
```

Note the flags: `adhoc` without `runtime`, and resources sealed. electron-builder 26.8.1 already falls back to an ad-hoc signature on arm64 when it finds no certificate, so simply deleting `identity: null` would also have worked; `'-'` says it explicitly.

## Gatekeeper still says no, but it's a no you can override

Ad-hoc signing doesn't make the app trusted. `spctl` still rejects it:

```
$ spctl -a -vvv -t exec LiveClaw.app          # identity: "-"
LiveClaw.app: rejected
```

Both are rejections, but what macOS offers differs. For a damaged app the dialog only offers to move it to the Trash, and System Settings has no Open Anyway button for it; only removing the quarantine flag by hand gets it running. A rejected but validly signed app can be allowed from System Settings. The README gives both ways. One is to remove the quarantine flag after copying the app to Applications:

```bash
xattr -dr com.apple.quarantine /Applications/LiveClaw.app
```

The other is to try opening it once, then allow it in System Settings → Privacy & Security → Open Anyway. Older guides say to right-click the app and choose Open, but macOS 15 removed that shortcut.

The only way to skip this step for users is the paid path: a Developer ID certificate, the hardened runtime back on, and notarization. Until then, LiveClaw ships with this configuration.
