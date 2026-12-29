<img src="assets/icon.svg" width="64" height="64" alt="">

# Rust Booster

Learn Rust by reading and judging code, not by memorising syntax.

When AI writes most of the code, the skill that matters is reviewing it: predicting what a function does, knowing whether the compiler accepts it, spotting where it panics, and telling which of two working versions fits the requirements. Rust Booster trains exactly that, from the first lesson, following the order of [The Rust Programming Language](https://doc.rust-lang.org/book/).

It is a web app you run on your own machine. Explanations are available in Korean (with Rust terms kept in English) and in English.

> Status: prototype. Chapter 3 (variables, types, functions, control flow), chapter 4 (ownership, borrowing, slices), chapter 5 (structs, derive, methods) and chapter 6 (enums, `Option`, `match`, `if let`) are complete. Chapter 7 (packages, crates, modules) is complete as well, and is read inside real repositories. Chapter 8 (`Vec`, `String`, `HashMap`), chapter 9 (`panic!`, `Result`, `?`), chapter 10 (generics, traits, lifetimes), chapter 11 (tests, run with a real `cargo test`), chapter 12 (a command line program: arguments, environment variables, stdout, stderr, exit code), chapter 13 (closures and what they capture, `FnOnce`/`FnMut`/`Fn`, iterators and lazy adapters, `minigrep` rewritten with iterators), chapter 14 (dev and release profiles, documentation comments run as tests, the public API and publishing, workspaces, `cargo install`), chapter 15 (`Box`, `Deref` and deref coercion, `Drop`, `Rc`, `RefCell` and interior mutability, reference cycles and `Weak`), chapter 16 (threads and `join`, `move` closures and scoped threads, channels, `Mutex` and its guard, `Arc<Mutex<T>>`, `Send` and `Sync`), chapter 17 (futures and `.await`, tasks and `join`, async channels, yielding and timeouts, streams, `Pin`, tasks next to threads), chapter 18 (encapsulation and what Rust has in place of inheritance, trait objects and `dyn`, dynamic dispatch and dyn compatibility, the state pattern, states as an enum and as types), chapter 19 (where patterns go, refutability and `let ... else`, literals, names and ranges, destructuring, `_` and `..`, match guards and `@`), chapter 20 (raw pointers and `unsafe`, `extern`, `static mut` and unsafe traits, associated types and operator overloading, methods with the same name, newtypes, type aliases, `!` and `?Sized`, function pointers, `macro_rules!`, procedural macros with `syn` and `quote`) and chapter 21 (a web server over TCP, requests and responses, a thread pool, jobs over a channel behind `Arc<Mutex<_>>`, graceful shutdown) are complete too. 743 problems in all. Chapters 1 and 2 (installation, the guessing game) are not covered.

## How a lesson works

1. **Warm-up.** One or two problems before any explanation. Wrong guesses do not count.
2. **Concept card.** A three to five minute read: one mental model, the syntax you need to read the code, and how it differs from Python.
3. **Problems**, in six stages:

| Stage | You do | Checked by |
| --- | --- | --- |
| 1 Trace / Locate | Predict the output, or find where a name is defined in a real repository | rustc / rust-analyzer index |
| 2 Compile? / Fix | Say whether it compiles and where it fails, or make it compile | rustc |
| 3 Panic? / Tests? / Run? | Pick the inputs that panic, say what `cargo test` reports for each test, or predict one run of a command line program: its stdout, what it writes to stderr, and its exit code | rustc / cargo |
| 4 Compare | Choose between two working versions and say why | rustc + LLM |
| 5 Review | Write review comments on working code | LLM against a rubric |
| 6 Design | Choose a signature for given requirements and say why | LLM against a rubric |

From chapter 7 on, problems can span several files, and Locate problems open a read-only snapshot of a real repository in an explorer. Go to definition is switched off until you submit, because predicting where it lands is the exercise. Afterwards the app shows the route: each `mod` declaration and the file it loads, each `Cargo.toml` line that names another crate, and each `pub use` the path goes through.

From chapter 11 on, a problem can be a library with its tests. Compile? and Fix problems are then built and judged by `cargo test`, and the result panel shows cargo's real output. Fixing means that every test passes without deleting or switching off a test.

From chapter 12 on, a problem can be one run of a command line program. Run? problems show the command (`IGNORE_CASE=1 cargo run -- to poem.txt > output.txt`) and ask for stdout, what goes to stderr (nothing, a message, or a panic) and the exit code. The program is built by cargo and started with exactly those arguments and environment variables, and nothing else in its environment. A Fix problem can state its goal as several such runs, and Compare and Review problems can show the one run their code was tried with.

From chapter 14 on, the way a problem is built is part of the problem. A run can use the release profile (`cargo run --release`), and the sandbox under such a problem has a `--release` switch, so the same code can be run both ways. `cargo test` problems list the examples in documentation comments as tests of their own (`src/lib.rs - with_tax (line 19)`). A problem can be a workspace of several crates, where a run names its package (`cargo run -p adder`) and the file a Fix problem edits can be a `Cargo.toml`. cargo runs offline, so a dependency can only be another crate of the same problem.

From chapter 16 on, a Run? problem can ask whether the program ends at all. A program that is still running after 5 seconds is stopped and recorded as one that never ends: it has no exit code, and the answer is its output up to that point. A Fix problem can start from a program that builds and then hangs.

Chapter 17 is the first whose code needs crates beyond the standard library. Its problems use `trpl`, the Book's own crate over tokio and futures, and its review lab uses tokio directly (`#[tokio::main]`, `tokio::select!`). The crate is built once from `content/crates/trpl` and its lock file, into the app's data folder, and every problem of the chapter is compiled against that one build. The first build downloads tokio, futures and tokio-stream from crates.io through cargo, so it needs a network connection once; after that nothing is downloaded. The programs run on a real multi-threaded runtime, so the problems are written to have one answer: their order is fixed by `.await` and `join`, or by waits that differ by 50 ms or more. The sandbox under a chapter 17 problem can use the same crates.

Chapter 20 writes procedural macros, with `syn` and `quote`. Both come out of that same build, because tokio's own macros are written with them. Such a problem is a workspace of a macro crate and a program that uses it.

Some programs of chapter 21 are real servers. Each opens a TCP port on `127.0.0.1` that the operating system picks, and the visitor is a thread of the same program, so nothing is reachable from outside and no port has to be free.

A tutor panel beside the lesson knows which screen you are on. Before you submit it gives hints only; afterwards it can discuss the answer.

Every fact in the answer keys (output, error code, error line, panic message, where a name is defined) comes from running the real compiler or from a rust-analyzer index, never from a model. The LLM only judges your written reasoning against a fixed rubric. Without an LLM the app still works: you grade written answers yourself against the same rubric.

## Requirements

- Node.js and [pnpm](https://pnpm.io). Developed and tested on Node 25; older versions are untested.
- [Rust](https://rustup.rs) (`rustc` and `cargo` on your `PATH`). The curriculum was verified with rustc and cargo 1.96.1.
- A network connection the first time a chapter 17 problem is built (or `pnpm verify` is run), for cargo to download tokio and futures. Everything else works offline.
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
- `problems/<id>.yaml`: one problem each, with the answer the author expects. A problem holds either one snippet (`code`) or a small crate (`files`, rooted at `src/main.rs`). In test mode (`kind: tests`, or `test: true`) the snippet is a library and `files` is a cargo package with `src/lib.rs` and `tests/`. A `kind: cli` problem states one run (`run: {args, env, redirect}`) and what it leaves (`expect: {stdout, stderr, exit}`); its `files` may hold a `Cargo.toml`, `src/lib.rs` and the data files the program reads. A fix problem can list `runs` in place of one expected output, and compare and review problems take a `run` (review also `data` files). A compile problem whose error has no code, as rustc's "future cannot be sent between threads safely" does, states `error: no-code`; a lint that is an error by default is stated by its name, as in `error: static_mut_refs`
- `chapter.yaml` can list `crates:` out of `trpl`, `tokio`, `futures`, `syn` and `quote`. The problems of that chapter, and the sandbox under them, are then compiled against the crates built from `content/crates/trpl`

After any change run:

```sh
pnpm verify
```

This compiles and runs every snippet, checks each stated answer against what rustc, `cargo test` and the built program really do, and writes `content/facts.json`. The server refuses to start if a problem has changed since it was last verified.

It also stops on `**bold**` that would show as asterisks. Markdown does not close bold text when the closing `**` follows punctuation and a letter comes right after, which is what a Korean particle does: write `**"..."를**`, not `**"..."**를`.

### Repository snapshots

Locate problems point into `content/repos/<id>/`:

- `repo.yaml`: name, URL, the exact commit, and the license
- `files/`: the `.rs` files and `Cargo.toml` manifests at that commit, unchanged. Other files of the repository are left out
- `index.json`: where every name is defined, built once by the author

To add or refresh a snapshot, run [rust-analyzer](https://rust-analyzer.github.io) on a checkout of that commit and convert its output:

```sh
rust-analyzer scip .                    # in the checkout; writes index.scip
pnpm index-repo <id> path/to/index.scip
pnpm verify
```

A Locate problem asks for one of three things (`find.what`): the `definition` of a name written at a given place, the `mod` `declaration` that makes a file part of a crate, or the `entry` point (`main`) of the crate that starts at a given root file. For `entry`, `via` is the `Cargo.toml` line that names the root; without it, the verifier checks that no line names the root and that it sits in one of Cargo's conventional places.

A Locate problem that asks for a definition reached through a re-export or another crate lists those stops under `find.via`: the `pub use` (or `pub extern crate`) line, or the `Cargo.toml` line that names the crate. `pnpm verify` checks every stop against the index and builds the route from them.

Indexing can compile and run the build scripts of the repository and its dependencies, so do it only for code you trust. Learners need neither rust-analyzer nor the dependencies: the app reads `index.json`.

## Layout

```
content/   lessons, repository snapshots, the crate chapter 17 builds on, verified facts
server/    Hono API: answer checking, rustc runner, LLM providers, progress
shared/    types shared by server and web
src/       React app
scripts/   content verification, repository indexing
```

## Third-party code

`content/repos/` holds parts of three repositories, each at one commit, for learners to read. Only the `.rs` files and `Cargo.toml` manifests are included, unchanged. The license texts are kept beside each snapshot.

| Snapshot | Repository | Commit | License |
|---|---|---|---|
| `content/repos/hyperfine/` | [sharkdp/hyperfine](https://github.com/sharkdp/hyperfine) | `c516152` | MIT OR Apache-2.0 |
| `content/repos/bat/` | [sharkdp/bat](https://github.com/sharkdp/bat) | `fe0ba83` | MIT OR Apache-2.0 |
| `content/repos/ripgrep/` | [BurntSushi/ripgrep](https://github.com/BurntSushi/ripgrep) | `496a9db` | Unlicense OR MIT |

`content/crates/trpl/` holds `trpl` 0.3.0 from [rust-lang/book](https://github.com/rust-lang/book/tree/main/packages/trpl) (MIT OR Apache-2.0, both license texts are beside it), with its HTTP helpers taken out. It is built, not read: the code of chapter 17 compiles against it.
