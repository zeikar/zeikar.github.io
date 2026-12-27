---
layout: project
title: "Backend Interview Guide"
description: "Korean backend interview guide (백엔드 개발자 면접 가이드) covering questions on databases, data platforms, cloud infrastructure, system design, and programming, drafted and reviewed with Codex, Claude Code, and an agent harness."
tagline: "Interview Questions in Korean"
tech_stack: ["Codex", "Claude Code", "Agent Harness", "Markdown", "Python", "GitHub"]
github_url: "https://github.com/zeikar/backend-interview-guide"
demo_url: "https://zeikar.dev/backend-interview-guide/"
image: "/assets/images/projects/backend-interview-guide.png"
gadget_no: 6
date: 2024-09-01
---

A Korean-language knowledge base for backend interview questions — built because solid mid-to-senior interview material in Korean is genuinely hard to find. It's Markdown-first and organized for prep, not flashcards: each topic is about explaining trade-offs out loud, not memorizing a definition.

## What's covered

Five categories:

- **Database** — modeling, transactions, locking, caching, NoSQL, optimization
- **Data Platform** — OLTP vs OLAP, CDC and the outbox pattern, Hadoop, stream processing
- **Cloud & Infrastructure** — Kubernetes, serverless, deployment and operations, messaging and service-to-service communication
- **System Design** — scalability, load balancing, multi-tenancy, security design
- **Programming** — languages, data structures, algorithms, networking, operating systems, concurrency, testing

## How it was written

This was also an experiment in agent-assisted writing at scale: I used Codex, Claude Code, and an agent harness to draft and review documents in parallel, then made a final human pass to flatten the tone and cut weak explanations. The harness behind it — separate writer, reviewer, and consistency-checker agents instead of one all-in-one — is its own write-up: [Three Agents, One Document](/blog/three-agents-one-document/). Keeping dozens of docs coherent meant leaning on structure — category indexes, consistent topic boundaries, and a Markdown link checker so navigation doesn't rot as the corpus grows. Licensed CC BY 4.0.
