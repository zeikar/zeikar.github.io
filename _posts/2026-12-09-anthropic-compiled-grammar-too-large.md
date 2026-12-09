---
title: "Anthropic API 400 \"The compiled grammar is too large\" with Structured Outputs"
subtitle: "Two new keys in a Zod output schema, and every Claude request came back 400. The same entry schema was written out three times; sending it once through a $ref with the AI SDK's useReferences got requests through again."
date: 2026-12-09
unit: riroa
lang: en
translations:
  ko: /blog/ko/anthropic-compiled-grammar-too-large/
description: "Why Claude structured outputs return 400 \"The compiled grammar is too large\" and how zodSchema's useReferences in the Vercel AI SDK shrinks the schema."
---

In [Riroa](/projects/riroa/)'s Live mode, the social feed its AI characters keep going, one model call writes a whole turn as structured output: posts, comments, replies and a few bookkeeping lists, all described by one Zod schema and sent through the Vercel AI SDK. Then I added two keys to the schema, and every turn failed with a 400:

```
The compiled grammar is too large
```

No turn got through, and none of my unit tests noticed. This post covers the cause, the one-line fix, and how close to the limit I turned out to be.

## Claude compiles your schema into a grammar

Structured outputs on the Claude API aren't validated after the fact. The schema you send in `output_config.format` is compiled into a grammar, and sampling is constrained by it, so the model can't produce anything that doesn't match. Anthropic's [structured outputs page](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) lists a few explicit limits (20 strict tools, 24 optional parameters, 16 parameters with union types per request), and then says there are additional internal limits on the compiled grammar's size. Optional parameters, union types, nesting and the number of tools interact, so a schema can stay under every published number and still compile into something too big.

The docs describe that case as a 400 with "Schema is too complex for compilation". The message I got was "The compiled grammar is too large", also a 400, coming from the same grammar size limits as far as I can tell. Neither tells you how far over you are.

With the AI SDK, `Output.object({ schema })` takes the Zod schema, converts it to JSON Schema, and `@ai-sdk/anthropic` sends it as `output_config.format` with `type: "json_schema"` on models that support it (the provider's default `structuredOutputMode: "auto"`). That's the path my schema took.

## The same entry, written out three times

The two keys weren't large. What made the schema large was a repetition that was already there: the entry a turn produces (a post or a comment, with an author, text, an optional parent and so on) appears in three different arrays of the turn. A reduced, made-up version of the shape:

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

In TypeScript, `entry` is one value used three times. In the JSON Schema the AI SDK sends by default, it isn't. `zodSchema()` in `@ai-sdk/provider-utils` defaults to `useReferences: false`, which calls Zod 4's `toJSONSchema` with `reused: "inline"`, so every use of `entry` is expanded in place. Converting the reduced shape above both ways:

```
useReferences false  1279 bytes  entry written out 3 times
useReferences true    876 bytes  entry written out once
```

My real entry schema had more fields, including nullable ones, which are union types to the grammar compiler. Three full copies of it were most of the schema, and the two new keys pushed the total over.

## Send it once with `useReferences`

The fix is to wrap the schema in `zodSchema()` yourself and turn references on:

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

With references on, Zod writes `entry` once under `definitions` and points each use at it:

```json
"feed": { "type": "array", "items": { "$ref": "#/definitions/__schema0" } },
"section": { "...": "...", "entries": { "type": "array", "items": { "$ref": "#/definitions/__schema0" } } },
"definitions": {
  "__schema0": { "type": "object", "properties": { "author": { "type": "string" }, "...": {} } }
}
```

The Claude API supports `$ref`, `$defs` and `definitions` in structured output schemas (recursive schemas and external `$ref`s aren't supported), and `@ai-sdk/anthropic`'s schema sanitizer passes `$ref` and `definitions` through untouched. From the next run on, turns came back without the 400.

I only changed it for Anthropic. Other providers had been taking the inline schema without complaint, so they keep it. A unit test keeps that difference from breaking: it takes the schema each provider is sent and counts the copies of the entry. Something like:

```ts
it.each([
  ["anthropic", 1],
  ["other", 3],
])("sends %s the entry schema written out %i times", (provider, copies) => {
  const sent = JSON.stringify(outputSchemaFor(provider));
  expect(sent.split('"parentId":{').length - 1).toBe(copies);
});
```

(`"parentId":{` counts copies of the entry; a bare `"parentId"` would also match each copy's `required` list.)

Versions, for the record: `ai` 7.0.128, `@ai-sdk/anthropic` 4.0.82, `@ai-sdk/provider-utils` 5.0.54, `zod` 4.3.6.

## Only a shared instance becomes a $ref

`reused: "ref"` only shares the same schema object. Two separately written `z.object({ x: z.string() })` with the same fields stay inline; only one schema instance used in several places becomes a `$ref`.

That cuts both ways. If you build a schema by copy-pasting the same object literal, `useReferences` won't shrink anything, and you have to hoist it into one constant first. And a small helper schema you reuse across many keys gets pulled out into its own definition too, which changes the shape you send. I wanted the schema I had measured the limit with to stay exactly as it was, so those keys get a fresh schema each, made by a factory function, instead of one shared instance.

## Unit tests can't see this limit

My tests use a mock model, as most AI SDK tests do. The mock accepts any schema, so the limit simply doesn't exist there. What caught it was an end-to-end check script that plays real turns against the real API, and it failed on every turn. If you use structured outputs with a big schema, something in your pipeline has to send the real schema to the real API before it ships.

Probing the limit taught me two more things.

The limit is close, and nothing shows how close. After switching to references I measured the headroom by adding keys and running the check: roughly one more small array key fit. The next feature needed a list of id pairs. As an array of small objects it crossed the limit again; as an array of plain strings that I parse myself, it fit. I took the strings, and the parsing and validation moved into my code.

Measure with the largest variant. One key is in the schema only for some requests. Probe with a request that carries every optional part, or the limit turns up in production on just the requests that have it.

When a schema does hit the limit, the docs suggest making optional parameters required where a default is reasonable (each optional parameter roughly doubles a part of the grammar's state space), flattening nesting, and splitting many strict tools across separate requests, and their limits table calls union types especially expensive. The schema changes among those all change what the output looks like. Removing duplicated subschemas with `$ref` was the only cut that left it as it was.
