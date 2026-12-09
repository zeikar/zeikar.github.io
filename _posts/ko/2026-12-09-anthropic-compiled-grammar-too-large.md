---
title: "Anthropic API 구조화 출력의 400 에러 \"The compiled grammar is too large\""
subtitle: "Zod 출력 스키마에 키 두 개를 더했더니 Claude 요청이 전부 400으로 돌아왔다. 같은 항목 스키마가 세 번 펼쳐져 들어가고 있었고, AI SDK의 useReferences로 $ref 하나로 묶자 다시 통과했다."
date: 2026-12-09
unit: riroa
translations:
  en: /blog/anthropic-compiled-grammar-too-large/
description: "Claude 구조화 출력이 400 \"The compiled grammar is too large\"를 내는 이유와, Vercel AI SDK zodSchema의 useReferences로 스키마를 줄이는 법."
---

[Riroa](/projects/riroa/)의 Live는 AI 캐릭터들이 매일 이어 가는 소셜 피드인데, 여기서는 모델 호출 한 번이 한 턴을 통째로 구조화 출력으로 써 낸다. 글, 댓글, 답글, 그리고 기록용 목록 몇 개가 Zod 스키마 하나에 들어 있고, Vercel AI SDK로 보낸다. 여기에 키 두 개를 더했더니 모든 턴이 400으로 실패했다.

```
The compiled grammar is too large
```

한 턴도 통과하지 못했는데 단위 테스트는 하나도 잡지 못했다. 원인과 한 줄짜리 해결법, 한도에 얼마나 가까웠는지를 정리해 둔다.

## Claude는 스키마를 문법으로 컴파일한다

Claude API의 구조화 출력은 나중에 검사하는 방식이 아니다. `output_config.format`으로 보낸 스키마를 문법(grammar)으로 컴파일하고, 토큰을 고를 때부터 그 문법에 맞는 것만 고르게 한다. 그래서 스키마에 맞지 않는 출력은 처음부터 나올 수 없다. Anthropic의 [구조화 출력 문서](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)에는 명시된 한도가 몇 개 있다. 요청당 strict 도구 20개, 선택(optional) 파라미터 24개, 유니언 타입 파라미터 16개다. 그리고 컴파일된 문법의 크기에는 따로 내부 한도가 있다고 적혀 있다. 선택 파라미터, 유니언 타입, 중첩, 도구 수가 서로 곱해지기 때문에, 공개된 숫자를 전부 지켜도 컴파일 결과는 너무 커질 수 있다.

문서는 이 경우를 "Schema is too complex for compilation"이라는 400 에러로 설명한다. 내가 받은 건 "The compiled grammar is too large"였고 역시 400이었다. 같은 문법 크기 한도에서 나온 에러로 보인다. 둘 다 한도를 얼마나 넘었는지는 알려 주지 않는다.

AI SDK에서 `Output.object({ schema })`는 Zod 스키마를 JSON Schema로 바꾸고, 지원하는 모델이면 `@ai-sdk/anthropic`이 이것을 `type: "json_schema"`인 `output_config.format`으로 보낸다(provider 기본값 `structuredOutputMode: "auto"`). 내 스키마도 이 경로로 갔다.

## 같은 항목이 세 번 펼쳐져 있었다

새로 넣은 키 두 개는 크지 않았다. 스키마를 키운 건 원래 있던 반복이었다. 턴이 만들어 내는 항목(작성자, 본문, 부모 글 같은 걸 가진 글이나 댓글)이 턴 안의 서로 다른 배열 세 곳에 들어간다. 지어낸 예로 줄여 쓰면 이런 모양이다.

```ts
const entry = z.object({
  author: z.string(),
  text: z.string(),
  parentId: z.string().nullable(),
  tags: z.array(z.string()),
});

const turn = z.object({
  feed: z.array(entry),
  section: z.object({ title: z.string(), entries: z.array(entry) }),
  later: z.object({ entries: z.array(entry) }),
});
```

TypeScript에서 `entry`는 값 하나를 세 번 쓰는 것이다. 하지만 AI SDK가 기본으로 보내는 JSON Schema에서는 그렇지 않다. `@ai-sdk/provider-utils`의 `zodSchema()`는 기본값이 `useReferences: false`이고, 이때 Zod 4의 `toJSONSchema`를 `reused: "inline"`으로 불러서 `entry`를 쓰는 자리마다 전부 펼쳐 넣는다. 위의 줄인 스키마를 두 방식으로 바꿔 보면 이렇다.

```
useReferences false  1279 bytes  항목 3벌
useReferences true    876 bytes  항목 1벌
```

실제 항목 스키마는 필드가 더 많았고 nullable 필드도 있었다. nullable은 문법 컴파일러 입장에서는 유니언 타입이다. 이 항목이 통째로 세 벌 들어간 게 스키마의 대부분이었고, 거기에 키 두 개가 얹히자 한도를 넘었다.

## `useReferences`로 한 번만 보낸다

스키마를 직접 `zodSchema()`로 감싸고 참조를 켜면 된다.

```ts
import { Output, streamText, zodSchema } from "ai";

const result = streamText({
  model,
  output: Output.object({
    schema: isAnthropic
      ? zodSchema(turn, { useReferences: true })
      : turn,
  }),
  // ...
});
```

참조를 켜면 Zod가 `entry`를 `definitions` 아래에 한 번만 쓰고, 쓰는 자리마다 그쪽을 가리킨다.

```json
"feed": { "type": "array", "items": { "$ref": "#/definitions/__schema0" } },
"section": { "...": "...", "entries": { "type": "array", "items": { "$ref": "#/definitions/__schema0" } } },
"definitions": {
  "__schema0": { "type": "object", "properties": { "author": { "type": "string" }, "...": {} } }
}
```

Claude API는 구조화 출력 스키마에서 `$ref`, `$defs`, `definitions`를 지원한다(재귀 스키마와 외부 `$ref`는 안 된다). `@ai-sdk/anthropic`의 스키마 정리 함수도 `$ref`와 `definitions`를 건드리지 않고 넘긴다. 다음 실행부터 400 없이 턴이 나왔다.

바꾼 건 Anthropic 쪽뿐이다. 다른 provider는 펼친 스키마를 문제없이 받고 있어서 그대로 뒀다. 이 차이가 깨지지 않게 단위 테스트를 넣었다. provider마다 보내는 스키마를 받아서 항목이 몇 벌 들어 있는지 센다. 대략 이런 모양이다.

```ts
it.each([
  ["anthropic", 1],
  ["other", 3],
])("sends %s the entry schema written out %i times", (provider, copies) => {
  const sent = JSON.stringify(outputSchemaFor(provider));
  expect(sent.split('"parentId":{').length - 1).toBe(copies);
});
```

(`"parentId":{`로 세야 항목 수가 나온다. 그냥 `"parentId"`로 세면 항목마다 `required` 목록에 있는 것까지 같이 걸린다.)

버전은 `ai` 7.0.128, `@ai-sdk/anthropic` 4.0.82, `@ai-sdk/provider-utils` 5.0.54, `zod` 4.3.6이다.

## 같은 모양이어도 같은 인스턴스여야 $ref가 된다

`reused: "ref"`는 같은 스키마 객체일 때만 공유한다. 필드가 똑같은 `z.object({ x: z.string() })`를 두 번 따로 쓰면 둘 다 펼쳐진 채로 남는다. 스키마 인스턴스 하나를 여러 곳에서 쓸 때만 `$ref`가 된다.

그래서 조심할 점이 두 가지 있다. 같은 객체 리터럴을 복사해 붙여서 스키마를 만들었다면 `useReferences`를 켜도 줄어드는 게 없다. 먼저 상수 하나로 끌어올려야 한다. 반대로 여러 키에서 같이 쓰는 작은 헬퍼 스키마도 따로 정의로 빠져서, 보내는 스키마 모양이 바뀐다. 나는 한도를 잰 스키마를 그대로 두고 싶어서, 그런 키는 인스턴스 하나를 같이 쓰지 않고 팩토리 함수로 키마다 새로 만든다.

## 단위 테스트로는 이 한도가 안 보인다

내 테스트는 AI SDK 테스트가 대개 그렇듯 mock 모델을 쓴다. mock은 어떤 스키마든 받아 주니 거기에는 이 한도가 아예 없다. 이번 에러를 잡은 건 실제 API로 턴을 돌려 보는 점검 스크립트였고, 모든 턴에서 실패했다. 큰 스키마로 구조화 출력을 쓴다면, 배포 전에 실제 스키마를 실제 API에 보내 보는 단계가 어딘가에는 있어야 한다.

한도를 재 보면서 두 가지를 더 알게 됐다.

한도는 가까운데, 얼마나 가까운지는 보이지 않는다. 참조로 바꾼 뒤 키를 하나씩 더해 가며 점검을 돌려 여유를 재 봤더니, 작은 배열 키 하나 정도가 더 들어갔다. 다음 기능에는 id 쌍 목록이 필요했다. 작은 객체 배열로 넣으니 다시 한도를 넘었고, 문자열 배열로 넣고 내 쪽에서 파싱하니 들어갔다. 문자열 쪽을 택했고, 대신 파싱과 검증은 내 코드가 맡게 됐다.

재는 건 가장 큰 경우로 해야 한다. 요청에 따라 스키마에 들어가기도 하고 빠지기도 하는 키가 하나 있다. 선택적인 부분이 전부 붙은 요청으로 재지 않으면, 그 키가 붙은 요청에서만 운영 중에 한도에 걸린다.

한도에 걸렸을 때 문서가 권하는 방법도 있다. 기본값이 뻔한 선택 파라미터는 필수로 바꾸고(선택 파라미터 하나가 문법 상태 공간의 일부를 대략 두 배로 늘린다), 중첩을 평평하게 펴고, strict 도구가 많으면 요청을 나눠 보낸다. 한도 표에는 유니언 타입이 특히 비싸다고도 적혀 있다. 이 중 스키마를 고치는 방법은 전부 출력 모양이 바뀐다. 모양을 그대로 둔 채 줄인 건 `$ref`로 중복을 없앤 것뿐이었다.
