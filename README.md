# Zero 2076 Bot

Zero is a Telegram role bot with a low-cost local architecture:

- persona and runtime config in `config/`
- internal knowledge in `data/kb/core/`
- external knowledge snapshots in `data/kb/external/`
- short-term and long-term memory in `data/memory/`
- Anthropic Claude model provider

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create your local env file:

```bash
cp .env.example .env
```

3. Fill in at least:

```env
TELEGRAM_BOT_TOKEN=...
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-haiku-4-5-20251001
```

4. Start the bot:

```bash
npm start
```

## Commands

- `/start` resets short-term chat history for the current chat
- `/clear` clears the current chat history
- `/status` shows the current long-term growth state the bot remembers for this chat

## Knowledge Base

Core knowledge lives in `data/kb/core/` as Markdown files with frontmatter.

Suggested format:

```md
---
id: zero-origin
title: Zero origin
type: core
tags: persona, lore
updated_at: 2026-03-29
source: manual
---

Your content here.
```

If you have older raw notes in `test.txt`, you can convert them into a Markdown knowledge note:

```bash
npm run rebuild-kb
```

## Memory

Short-term memory is stored per chat in:

- `data/memory/short_term/<chat_id>.json`

Long-term memory is stored per chat in:

- `data/memory/long_term/<chat_id>.json`

This long-term memory now tracks:

- stable profile facts
- projects
- goals
- active focus
- risks
- next actions

Inspect a user's memory:

```bash
npm run inspect-memory -- 123456789
```

## Personality Field Engine

Zero now has a first-pass personality-field architecture in addition to normal memory:

- dynamic self state in `data/self/field_state/`
- subjective traces in `data/self/subjective_memory/`
- high-dimensional stimulus parsing in `engine/stimulus-parser.js`
- field updates in `engine/field-updater.js`
- stance resolution in `engine/tension-resolver.js` and `engine/stance-builder.js`
- subjective trace writing in `engine/trace-writer.js`

This means the bot does not reply only from static persona text. Each user message first shifts Zero's current field state, then produces a stance, and only then gets rendered through Claude.

Use `/status` to see the current long-term and field-state summary for the active chat.

## Free External Updates

Source definitions live in `config/sources.json`.

Supported source types:

- `page`
- `rss`
- `github_releases`

Update and cache external information:

```bash
npm run update-sources
```

This writes:

- raw fetches to `data/cache/`
- structured records to `data/kb/external/`
- summarized Markdown notes to `data/kb/summaries/`

The updater now skips unchanged sources and only uses fresh external records during chat.

## Cost Control

The project is designed to keep token usage low:

- recent chat history is capped
- only a few memory items are injected
- only a few knowledge items are injected
- fresh external data is used only when the message suggests recency matters
- external updates happen offline, not on every message

Tune limits in `config/prompts.json`.

## Recommended Workflow

1. Add or refine core knowledge notes in `data/kb/core/`
2. Run `npm run update-sources` when you want fresh external material
3. Start the bot with `npm start`
4. Let users chat normally
5. Inspect long-term memory with `npm run inspect-memory -- <chat_id>`
6. Test deeper prompts such as identity pressure, philosophical questions, or emotionally dense admissions to see stance shifts
7. Periodically prune or refine memory and core notes based on real usage
