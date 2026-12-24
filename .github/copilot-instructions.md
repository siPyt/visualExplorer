# GitHub Copilot Instructions

## General Guidelines

- Follow the Universal Project Coding & Management Guide found in `.ai-ley/shared/global-instructions.md` when present. This local guide is excluded from Git.

## Codex setup and handoff

When the user opens this project on a new PC or asks for setup, follow "Set up Codex on a new PC" in README.md. If Codex is already running, skip installation and sign-in. Otherwise check VS Code extensions with `code --list-extensions` when available. For requested setup, install `openai.chatgpt` if missing and verify it appears in the list. If the CLI is unavailable, point the user to the workspace recommendation. Let the user complete browser sign-in personally. Never ask for or commit credentials.

Before resuming development, check Git status and recent commits and compare them with WHERE_WE_ARE.txt. Preserve local edits.
