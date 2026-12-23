<img src="assets/icon.svg" width="64" height="64" alt="">

# Rust Booster

Learn Rust by reading and judging code, not by memorising syntax.

When AI writes most of the code, the skill that matters is reviewing it: predicting what a function does, knowing whether the compiler accepts it, spotting where it panics, and telling which of two working versions fits the requirements. Rust Booster trains exactly that, from the first lesson, following the order of [The Rust Programming Language](https://doc.rust-lang.org/book/).

It is a web app you run on your own machine. Explanations are available in Korean (with Rust terms kept in English) and in English.

> Status: prototype. Chapter 3 (variables, types, functions, control flow), chapter 4 (ownership, borrowing, slices) and chapter 5 (structs, derive, methods) are complete, 88 problems in all. The other chapters are not written yet.

## How a lesson works

1. **Warm-up.** One or two problems before any explanation. Wrong guesses do not count.
2. **Concept card.** A three to five minute read: one mental model, the syntax you need to read the code, and how it differs from Python.
3. **Problems**, in six stages:

| Stage | You do | Checked by |
| --- | --- | --- |
| 1 Trace | Predict the output | rustc |
| 2 Compile? / Fix | Say whether it compiles and where it fails, or make it compile | rustc |
| 3 Panic? | Pick the inputs that panic | rustc |
| 4 Compare | Choose between two working versions and say why | rustc + LLM |
| 5 Review | Write review comments on working code | LLM against a rubric |
| 6 Design | Choose a signature for given requirements and say why | LLM against a rubric |

A tutor panel beside the lesson knows which screen you are on. Before you submit it gives hints only; afterwards it can discuss the answer.

Every fact in the answer keys (output, error code, error line, panic message) comes from running the real compiler, never from a model. The LLM only judges your written reasoning against a fixed rubric. Without an LLM the app still works: you grade written answers yourself against the same rubric.

## Requirements

- Node.js and [pnpm](https://pnpm.io). Developed and tested on Node 25; older versions are untested.
- [Rust](https://rustup.rs) (`rustc` on your `PATH`). The curriculum was verified with rustc 1.96.1.
- Optional, for the tutor and for grading written answers, one of:
  - [Claude Code](https://claude.com/claude-code), installed and signed in. The app calls it headlessly, so your Claude subscription is used and no key is needed.
  - An Anthropic API credential: run `ant auth login`, or set `ANTHROPIC_API_KEY`, before starting the app.

## Run

```sh
pnpm install
pnpm build
pnpm start        # http://localhost:4317
```

For development, `pnpm dev` runs the server and Vite together at http://localhost:5173.

Your answers and settings are stored in `.data/` in this folder. Set `PORT` to change the port and `RB_DATA_DIR` to move the data.

The server listens on 127.0.0.1 only and rejects requests from other sites, because it compiles and runs the Rust code you type. Do not expose it to a network.

## Writing content

Content lives in `content/<chapter>/<lesson>/`:

- `lesson.yaml`: title, Book section, and the order of problems
- `card.ko.md`, `card.en.md`: the concept card
- `python.ko.md`, `python.en.md`: the "coming from Python" note (optional)
- `problems/<id>.yaml`: one problem each, with the answer the author expects

After any change run:

```sh
pnpm verify
```

This compiles and runs every snippet, checks each stated answer against what rustc really does, and writes `content/facts.json`. The server refuses to start if a problem has changed since it was last verified.

## Layout

```
content/   lessons and verified facts
server/    Hono API: answer checking, rustc runner, LLM providers, progress
shared/    types shared by server and web
src/       React app
scripts/   content verification
```
