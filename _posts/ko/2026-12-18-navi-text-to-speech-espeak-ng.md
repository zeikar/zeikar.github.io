---
title: "아바타 나비어 TTS 만들기: eSpeak NG에 새 언어 추가하기"
subtitle: "영화 아바타의 외계어를 읽어 주는 TTS를 찾지 못해서 직접 만들었다. 개발은 Claude가 맡았지만 소리를 듣지 못해서, 목소리는 내가 듣고 골랐다."
date: 2026-12-18
unit: exoglot
translations:
  en: /blog/navi-text-to-speech-espeak-ng/
description: "영화 아바타의 나비어를 읽어 주는 TTS를 eSpeak NG로 만든 과정. 새 언어와 음소를 추가하는 방법, 신경망 TTS와 비교한 음성 샘플, WebAssembly로 브라우저에서 돌리기까지."
---

[Exoglot](/projects/exoglot/)은 영화 아바타의 나비어를 번역해 주는 사이트다. 번역 결과를 눈으로만 보니 아쉬워서 소리 내어 읽어 주는 기능을 붙이고 싶었는데, 나비어 문장을 읽어 주는 TTS는 찾을 수 없었다. 그래서 eSpeak NG에 나비어 음성을 새로 만들어 넣었다. 지금은 이렇게 읽는다.

<figure class="audio-clips">
  <div><span><i lang="art-x-navi">Oel ngati kameie</i> &ldquo;당신을 봅니다&rdquo;</span><audio controls preload="metadata" src="/assets/audio/navi-tts/oel-ngati-kameie.mp3" aria-label="Oel ngati kameie"></audio></div>
  <div><span><i lang="art-x-navi">Fìtrr lu txon</i> &ldquo;오늘은 밤이다&rdquo;</span><audio controls preload="metadata" src="/assets/audio/navi-tts/fitrr-lu-txon.mp3" aria-label="Fìtrr lu txon"></audio></div>
</figure>

목소리는 로봇 같아도 한국어에 없는 소리까지 흉내 낸다. 그 소리를 내는 게 어려웠다.

## 나비어에서 내기 어려운 소리

나비어의 `px tx kx`는 방출음이다. 성대를 닫아 날숨을 막고 입안에 갇힌 공기를 밀어내며 터뜨리는 소리로, 조지아어와 일부 케추아어에 있고 한국어에는 없다. `rr`과 `ll`은 모음 자리에 들어가 음절을 이룬다. *fìtrr*("오늘")의 둘째 음절은 `t` 다음에 혀를 굴리는 소리뿐이다. 작은따옴표도 목을 잠깐 막았다 떼는 소리를 적는 글자라서, `'eylan`은 "친구"이고 `eylan`은 "친구들"이다.

상용 TTS는 발음기호(IPA)를 받는 곳도 있지만, 서비스가 정해 둔 음소(말소리의 단위)만 쓸 수 있다. Azure와 Google의 음소표에서는 방출음이 있는 언어를 찾지 못했고, Azure는 모르는 음소가 들어오면 400 에러를 낸다고 적어 두었다. 여기까지는 문서만 읽은 결과이고 실제로 돌려 보지는 않았다.

나비어 사전 [Reykunyu](https://reykunyu.lu)에는 사람이 녹음한 발음이 단어 2,500여 개에 붙어 있다. 하지만 단어 단위라 활용형과 문장은 읽을 수 없고, 쓰려면 녹음한 사람의 허락도 받아야 한다.

## 나비어 철자를 IPA로 바꾸기

나비어는 철자와 소리가 거의 일대일로 맞는다. 철자를 IPA로 바꾸는 데는 LLM이 필요 없고 규칙이면 된다. `tx`는 /tʼ/, `ng`는 /ŋ/ 하는 식으로 글자를 바꾸고 음절을 나눈다. 이 규칙만으로 음절을 나눠 보니 사전에 실린 단어 발음 3,048개 중 2,948개가 사전과 같았다. 사전에 있는 형태는 사전의 음절을 그대로 쓰니, 규칙은 주로 활용형에 필요하다.

강세는 규칙으로 알 수 없어서 사전에서 어근의 강세를 가져온다. 철자대로 읽지 않는 예외도 있다. `oe`("나")는 어미가 붙으면 `we`로 읽는다. 그래서 인사말 *Oel ngati kameie*의 첫 단어는 "오엘"보다 "웰"에 가깝다.

## Toucan은 방출음을 거의 무시했다

발음기호를 직접 받는 엔진 중에서 둘을 골랐다. IMS-Toucan은 7,000개가 넘는 언어를 지원한다는 오픈소스 신경망 TTS이고, eSpeak NG는 음소를 하나하나 정의해서 쓰는 오래된 합성기다. 같은 단어와 문장 12개를 두 엔진에 넣었다.

비교는 Claude에게 맡겼는데, Claude는 소리를 듣지 못한다. 파형과 스펙트로그램을 보고 `tx`와 `t`가 실제로 다르게 나왔는지 확인하는 게 전부다. 아래는 *kaltxì*("안녕")와, 비교하려고 `tx`만 `t`로 바꾼 *kaltì*다.

<figure class="audio-clips">
  <div><span>Toucan, <i lang="art-x-navi">kaltì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/toucan-kalti.mp3" aria-label="Toucan, kaltì"></audio></div>
  <div><span>Toucan, <i lang="art-x-navi">kaltxì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/toucan-kaltxi.mp3" aria-label="Toucan, kaltxì"></audio></div>
  <div><span>eSpeak NG, <i lang="art-x-navi">kaltì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/espeak-kalti.mp3" aria-label="eSpeak NG, kaltì"></audio></div>
  <div><span>eSpeak NG, <i lang="art-x-navi">kaltxì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/espeak-kaltxi.mp3" aria-label="eSpeak NG, kaltxì"></audio></div>
</figure>

Toucan의 두 파일은 파형이 거의 겹친다. 방출음이 있는 케추아어로 설정했는데도 그렇다. 방출음 표시는 모델 입력까지 들어갔지만 소리에는 거의 반영되지 않았다. eSpeak은 `tx`를 터뜨린 뒤 60밀리초쯤 조용하다가 모음이 시작된다. 방출음에서 나타나는 특징이다.

Toucan도 `tx`를 `t`와 작은따옴표 소리로 나눠 적으면 비슷하게 흉내 낼 수 있었다. 그래도 들어 보고 eSpeak을 골랐다. 목소리는 어색한 기계음이지만 방출음은 더 또렷했다. Toucan은 수백 MB짜리 모델을 돌릴 서버가 필요하지만 eSpeak은 브라우저에서 돌아간다는 점도 컸다.

## eSpeak NG에 나비어 추가하기

eSpeak NG에는 클링온어는 물론 톨킨의 요정어인 신다린과 퀘냐까지 있는데 나비어는 없다. 2023년에 나비어 음성을 만들려던 사람이 [올린 질문](https://github.com/orgs/espeak-ng/discussions/1804)은 있다. `'eylan`의 작은따옴표를 eSpeak이 문장부호로 보고 지워 버린다는 내용이었다. 나는 철자 대신 음소를 바로 넣기 때문에 이 문제를 피할 수 있었다.

새 언어를 추가하는 데 필요한 파일은 많지 않다. eSpeak NG 소스의 `phsource` 폴더에 음소를 정의한 파일(`ph_navi`)을 넣고, 같은 폴더의 `phonemes` 끝에 두 줄을 더해 등록한다. `base1`은 eSpeak의 기본 음소표라서, 새로 정의하지 않은 소리는 여기서 가져온다.

```
phonemetable navi base1
include ph_navi
```

다음은 `espeak-ng-data/lang/art/navi`에 두는 음성 파일이다.

```
name navi
language art-x-navi
phonemes navi
dictionary navi
```

보통은 철자를 읽는 규칙과 사전도 만들어야 하지만, 나는 음소를 바로 넣으니 빈 파일이면 된다. 소스 폴더에서 이렇게 컴파일하면 나비어로 말한다. 마지막 줄의 `[[ ]]` 안이 *kaltxì*를 적은 음소다.

```
export ESPEAK_DATA_PATH=$PWD
touch dictsource/navi_rules dictsource/navi_list
espeak-ng --compile-intonations
espeak-ng --compile-phonemes
(cd dictsource && espeak-ng --compile=navi)
espeak-ng -v navi "[[kalt\`'I]]"
```

손이 가장 많이 가는 건 음소 정의다. `ph_navi`는 120줄이고, 방출음은 eSpeak에 들어 있던 방출음 녹음을 가져다 썼다. `kx`는 이렇게 생겼다.

```
phoneme k`
  vls vel stp
  lengthmod 2
  ipa kʼ
  Vowelin f1=0 f2=1700 -250 250 f3=-200 80 gpaus f4
  Vowelout f1=0 f2=2300 300 400 f3=-200 80 rms=20
  WAV(ustop/k_ejc, 80)
endphoneme
```

`WAV`가 그 녹음이고, `Vowelin`과 `Vowelout`은 앞뒤 모음과 이어지는 부분을 다듬는다.

`rr`은 그대로 가져올 소리가 없었다. 모음 자리에 오는 r은 eSpeak에도 있지만 혀를 굴리지 않는다. 그래서 r처럼 들리는 짧은 모음 뒤에 굴리는 r을 세 번 이어 붙였다. 위의 *Fìtrr lu txon*에서 들리는 소리다.

## 강세가 틀린 단어

나비어 동사는 접요사가 단어 안으로 들어간다. `taron`("사냥하다")에 과거를 뜻하는 ‹am›을 넣으면 `tamaron`이 된다. 강세는 어근의 첫 모음에 있으니 ta.ˈma.ɾon(ˈ 뒤가 강세)으로 읽어야 하는데, 처음에는 ˈta.ma.ɾon으로 나왔다. 어근과 활용형을 글자끼리 맞춰서 강세 자리를 찾았더니, 접요사의 `a`를 어근의 `a`로 착각한 것이다.

내 귀로는 알아챌 수 없는 실수였고, 코드 리뷰를 맡긴 다른 AI 에이전트가 찾아냈다. 사전에는 동사마다 접요사가 들어갈 자리가 적혀 있어서, 이제 그 자리에 접요사를 넣어 보고 강세를 찾는다. 동사에 접요사 10종을 넣은 4,150개 조합에서 강세가 어근의 제자리에 오는지 확인했더니 틀린 것이 없었다.

## eSpeak NG를 브라우저에서 돌리기

eSpeak NG는 C로 되어 있어서 WebAssembly로 컴파일할 수 있다. 다른 언어의 음소를 모두 빼고 나비어만 남겼더니 압축해서 300KB 정도가 됐다. 문장 하나를 합성하는 데 몇 밀리초면 되고, 음성은 브라우저 안에서 만들어지니 서버 비용도 들지 않는다. 단어와 문장 일곱 개를 네이티브 프로그램으로도 합성해 비교했더니 샘플 하나까지 모두 같았다.

라이선스는 따로 챙겨야 했다. eSpeak NG는 GPL이고 Exoglot은 MIT다. 그래서 eSpeak이 들어간 파일은 별도 폴더에 GPL로 두고, 페이지와는 웹 워커 메시지로만 주고받게 했다.

## 나비족은 아직 듣지 못했다

판도라와는 아직 통신이 연결되지 않아서 나비족의 평가는 받지 못했다. 연결되더라도 4광년 넘게 떨어진 곳이라 답이 오기까지 9년 가까이 걸린다. 지구에서 나비어를 하는 사람에게도 확인받지 못해서, 화면에 실제 발음과 다를 수 있는 합성 음성이라고 적어 두었다. 억양도 eSpeak의 기본값 그대로다.

직접 들어 보려면 [Exoglot](https://zeikar.dev/exoglot/)에서 문장을 번역하고 Listen을 누르면 된다. 음소 파일은 [`ph_navi`](https://github.com/zeikar/exoglot/blob/52cdf3b/speech/ph_navi), 빌드 스크립트는 [`build.sh`](https://github.com/zeikar/exoglot/blob/52cdf3b/speech/build.sh), IPA 변환은 [`ipa.ts`](https://github.com/zeikar/exoglot/blob/52cdf3b/src/phonetics/ipa.ts)에 있다.
