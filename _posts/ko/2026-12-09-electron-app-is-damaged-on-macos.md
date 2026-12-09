---
title: "Developer ID 없이 배포한 Electron 앱이 macOS에서 \"손상되었기 때문에 열 수 없습니다\"로 뜨는 문제"
subtitle: "유료 Apple 계정 없이 Apple Silicon용 Electron 앱을 배포했더니, 첫 빌드는 \"different Team IDs\"로 실행하자마자 죽었고, 그걸 고친 빌드는 macOS가 손상된 앱이라고 했다. 결국 hardened runtime을 끄고 identity \"-\"로 ad-hoc 서명해서 해결했다."
date: 2026-12-09
unit: liveclaw
translations:
  en: /blog/electron-app-is-damaged-on-macos/
description: "서명 없는 electron-builder 앱이 macOS에서 \"different Team IDs\"로 죽거나 \"손상된 앱\"으로 뜨는 이유와 ad-hoc 서명(identity \"-\")으로 고치는 법."
---

[LiveClaw](/projects/liveclaw/)는 데스크톱에 Live2D 캐릭터를 띄우는 Electron 앱이고, GitHub 릴리스에 Apple Silicon Mac용 `.dmg`를 올린다. 유료 Apple Developer 계정이 없어서 Developer ID 서명이나 공증(notarization)은 못 한다. 처음 열 때 "확인되지 않은 개발자" 경고 정도는 뜰 줄 알았는데, 실제로는 서로 다른 문제가 두 번 연달아 터졌다. 첫 번째를 고친 설정이 두 번째 문제를 만들었다.

아래 내용은 이 글을 쓰면서 macOS 27(Apple Silicon), electron-builder 26으로 다시 확인했다. 예전 릴리스와 고친 릴리스를 내려받고, 중간의 망가진 상태는 로컬에서 다시 빌드해서 셋 다 `codesign`과 `spctl`로 봤다.

## 첫 빌드: 창이 뜨기도 전에 죽는다

당시 최신 릴리스(v1.1.0)는 아예 열리지 않았다. 터미널에서 실행 파일을 직접 띄우면 이유가 나온다.

```
dyld[9794]: Library not loaded: @rpath/Electron Framework.framework/Electron Framework
  Referenced from: <…> /…/liveclaw.app/Contents/MacOS/liveclaw
  Reason: tried: '/…/liveclaw.app/Contents/Frameworks/Electron Framework.framework/Electron Framework'
  (code signature in <…> '/…/Electron Framework.framework/Versions/A/Electron Framework'
  not valid for use in process: mapping process and mapped file (non-platform) have different Team IDs)
```

Gatekeeper가 아니라 서명 자체가 문제라서, 내려받았든 아니든 모든 Mac에서 똑같이 죽는다. CI에 인증서가 없을 때 electron-builder가 만든 결과를 `codesign -dv`로 보면 이렇다.

```
Identifier=com.electron.app
CodeDirectory v=20500 size=433 flags=0x10002(adhoc,runtime) hashes=3+7 location=embedded
Signature=adhoc
TeamIdentifier=not set
```

`adhoc`은 아무 인증서 없이 서명했다는 뜻이고, `runtime`은 hardened runtime이 켜져 있다는 뜻이다. electron-builder는 기본값이 `hardenedRuntime: true`다. hardened runtime을 켜면 library validation도 같이 켜지는데, 그러면 프로세스는 Apple이나 같은 팀이 서명한 라이브러리만 불러올 수 있다. ad-hoc 서명에는 팀이 없으니 메인 바이너리가 자기 Electron Framework조차 못 불러오고, dyld가 첫 라이브러리에서 멈춘다. Electron에서 보통 쓰는 우회책은 `com.apple.security.cs.disable-library-validation` entitlement인데, 내 entitlements 파일에는 그게 없었다.

hardened runtime은 공증할 때만 필요하고 어차피 공증은 안 하니까 꺼 버렸다.

```yaml
mac:
  hardenedRuntime: false
  gatekeeperAssess: false
  identity: null
```

`gatekeeperAssess: false`는 서명 뒤에 electron-builder가 직접 돌리는 Gatekeeper 검사를 끄는 옵션일 뿐이다. 두 번째 문제는 `identity: null`에서 나왔다.

## 두 번째 빌드: "손상되었기 때문에 열 수 없습니다"

`identity: null`은 electron-builder에게 서명을 통째로 건너뛰라는 설정이다. 빌드 로그에도 그렇게 나온다.

```
• skipped macOS code signing  reason=identity explicitly is set to null
• arm64 requires signing, but identity is set to null and signing is being skipped
```

두 번째 줄이 단서다. Apple Silicon에서는 서명이 없는 실행 파일은 돌지 않기 때문에, Electron을 빌드할 때 링커가 Electron 바이너리에 ad-hoc 서명을 미리 해 둔다. 이 서명은 실행 파일 하나에만 걸려 있다. 앱 이름을 바꾸고 리소스를 넣는 과정에서 이 서명은 그대로라서, 결국 번들과 맞지 않는 서명을 단 실행 파일이 남는다.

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

골치 아프게도 빌드한 Mac에서는 멀쩡히 돈다. `dist/`에서 실행하면 정상적으로 뜬다. Gatekeeper는 quarantine 표시가 붙은 앱만 검사하는데, 이 표시는 브라우저가 내려받은 파일에 붙인다. 그러면 Gatekeeper가 앱을 검사하다 검증이 안 되는 서명을 발견하고, "확인되지 않은 개발자" 경고 대신 앱이 "손상되었기 때문에 열 수 없습니다"라며 휴지통으로 옮기라고 한다. `spctl`로 봐도 같은 이유로 실패한다.

```
$ spctl -a -vvv -t exec LiveClaw.app          # identity: null
LiveClaw.app: code has no resources but signature indicates they must be present
```

## 해결: `identity: "-"`

`-`는 codesign에서 ad-hoc 서명을 뜻하고, electron-builder도 그대로 넘겨준다. 서명을 건너뛰는 대신 번들 전체를 안쪽부터 ad-hoc으로 서명한다. 헬퍼, 프레임워크, 마지막으로 앱까지 서명하면서 리소스도 봉인한다. 지금 LiveClaw가 쓰는 설정이다([`electron-builder.yml`](https://github.com/zeikar/liveclaw/blob/main/electron-builder.yml)).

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

이제 릴리스 빌드가 검증을 통과한다.

```
Identifier=dev.zeikar.liveclaw
CodeDirectory v=20400 size=428 flags=0x2(adhoc) hashes=3+7 location=embedded
Sealed Resources version=2 rules=13 files=12

$ codesign --verify --deep --strict --verbose=2 LiveClaw.app
LiveClaw.app: valid on disk
LiveClaw.app: satisfies its Designated Requirement
```

플래그에 `runtime` 없이 `adhoc`만 남았고, 리소스도 봉인됐다. 사실 electron-builder 26.8.1은 인증서를 못 찾으면 arm64에서 알아서 ad-hoc 서명으로 넘어가서, `identity: null` 줄만 지워도 됐다. `'-'`는 그걸 명시적으로 적은 것이다.

## Gatekeeper는 여전히 막지만, 이번엔 풀 수 있다

ad-hoc 서명을 했다고 신뢰받는 앱이 되지는 않는다. `spctl`은 여전히 거부한다.

```
$ spctl -a -vvv -t exec LiveClaw.app          # identity: "-"
LiveClaw.app: rejected
```

같은 거부라도 macOS가 내주는 길이 다르다. 손상된 앱은 대화상자에 휴지통으로 옮기는 버튼만 있고, 시스템 설정에도 "그래도 열기"가 안 나온다. quarantine 표시를 직접 지워야만 열린다. 서명이 멀쩡한 앱은 거부돼도 시스템 설정에서 허용해 줄 수 있다. README에는 두 방법을 다 적어 뒀다. 하나는 앱을 응용 프로그램 폴더로 옮긴 뒤 quarantine 표시를 지우는 것이다.

```bash
xattr -dr com.apple.quarantine /Applications/LiveClaw.app
```

다른 하나는 앱을 한 번 열어 본 뒤 시스템 설정 > 개인정보 보호 및 보안에서 "그래도 열기"를 누르는 것이다. 예전 안내에는 앱을 우클릭해서 "열기"를 고르라고 나오는데, macOS 15부터는 이 방법이 막혔다.

사용자가 이 단계를 아예 안 거치게 하려면 돈이 드는 길밖에 없다. Developer ID 인증서를 받고, hardened runtime을 다시 켜고, 공증까지 하는 것이다. 그전까지 LiveClaw는 이 설정으로 배포한다.
