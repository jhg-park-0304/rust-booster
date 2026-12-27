## The one-line model

**A workspace is a set of packages that share one `Cargo.lock` and one `target` folder. Tied together, each is still a crate of its own.**

```text
add/
├── Cargo.toml        ← [workspace]
├── Cargo.lock        ← only one
├── target/           ← only one
├── adder/
│   ├── Cargo.toml
│   └── src/main.rs
└── add_one/
    ├── Cargo.toml
    └── src/lib.rs
```

The `Cargo.toml` at the top has no `[package]`; it has `[workspace]`.

```toml
[workspace]
resolver = "3"
members = ["adder", "add_one"]
```

## What is shared and what is separate

| | In a workspace |
|---|---|
| `Cargo.lock` | **one.** Every member uses the same version of an external crate |
| `target` | **one.** Whichever folder you build in, output goes to the `target` at the top. Members need not rebuild each other |
| `cargo build`, `cargo test` | run at the top, they cover **every member** |
| dependency declarations | **separate for each member.** A crate can use only what its own `Cargo.toml` lists |
| visibility | **separate for each crate.** `pub(crate)` reaches as far as that crate |
| publishing | **separate for each crate.** `cargo publish -p add_one` |

## For one member to use another

Being in the same workspace is not enough to use each other. Write it in the `Cargo.toml` of the crate that does the using.

```toml
# adder/Cargo.toml
[dependencies]
add_one = { path = "../add_one" }
```

`path` is a relative path as seen from the folder that `Cargo.toml` is in.

A dependency is not passed on through another. Even when `add_one` lists `rand`, `adder` has to list it in `adder/Cargo.toml` too before it can use `rand`. Listed in both places, the same version is used, because there is one `Cargo.lock`.

## -p picks one member

```text
$ cargo run -p adder
$ cargo test -p add_one
```

| Command (at the top) | Target |
|---|---|
| `cargo test` | the unit tests of every member, then the doc tests |
| `cargo test -p add_one` | the tests of `add_one` only |
| `cargo run -p adder` | the binary of `adder` |

`-p` only picks **what.** The program's current directory is still the folder where the command was typed. Files opened by a relative path are looked up there.

## cargo test stops at the crate that fails

In a workspace, `cargo test` tests the crates one at a time and stops at the crate where a failure shows up. The crates after it and the doc tests are not run.

```text
error: test failed, to rerun pass `-p add_two --lib`
```

To run everything, use `cargo test --no-fail-fast`.

## When to split into a workspace

As the Book puts it, as a project grows you may want to split it further into several library crates, and a workspace helps manage related packages that are developed together.

| What splitting gives | What it costs |
|---|---|
| the direction of dependencies between crates is written in `Cargo.toml` and enforced by the compiler | everything that crosses a boundary has to be `pub` |
| only the changed crate and the crates using it are rebuilt | sharing an internal helper makes it public API too |
| one crate can be published on its own | each crate has its own version and documentation to keep |

## Reviewer's checkpoints

- **`[dependencies]` of each member.** Do the dependencies point the way that was intended? Does a foundation crate know about a crate built on top of it?
- **"The tests pass."** Which command gave that result? A result with `-p` is about that crate.
- **A failed CI log.** Is there a `Running` line for every member? A crate that is absent did not pass; it was not run.
- **An item turned `pub` to cross a boundary.** Is it really public API of that crate, or was the crate split in the wrong place?
- **Code that opens a file by a relative path.** Which folder does it assume it runs in?
