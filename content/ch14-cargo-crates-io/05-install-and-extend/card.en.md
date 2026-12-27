## The one-line model

**`cargo install` builds someone else's program with the release profile and puts it on your `$PATH`. A `cargo-<name>` put there runs as `cargo <name>`.**

## 14.4: cargo install

```text
$ cargo install ripgrep
```

It fetches the source from crates.io, compiles it on your computer, and puts the resulting executable in the `bin` of the installation folder. If you installed Rust with rustup, that folder is `$HOME/.cargo/bin`. It has to be in your `$PATH` for you to run installed programs by name.

| Fact | Meaning |
|---|---|
| **only crates with a binary target** are installed | a crate with only a library cannot run on its own, so there is nothing to install |
| it builds with the **release profile** | the installed program has no `debug_assert!` and no overflow check (14.1) |
| it compiles on your computer | you need the Rust toolchain, and it takes time |

A binary target is the runnable program a crate gets when it has a `src/main.rs` or another file specified as a binary. In the Book's words, a library target is not runnable on its own and is suitable for including within other programs.

## Installing and depending are different things

| | `cargo install ripgrep` | adding `rand` to `[dependencies]` |
|---|---|---|
| What you get | a program to run | a library your code calls |
| Where it goes | `$HOME/.cargo/bin` | inside your project's build |
| Reach | your whole computer | this one project |
| Does `Cargo.toml` change? | no | yes |

The Book describes `cargo install` not as a replacement for system packages but as a convenient way for Rust developers to install tools that others have shared on crates.io.

## 14.5: cargo-name

If your `$PATH` has an executable named `cargo-something`, you can run it as `cargo something`. cargo does not need to be modified. Commands added this way are listed by `cargo --list`.

When cargo starts that program, **it passes the subcommand name as the first argument.**

| Typed | Arguments the program gets |
|---|---|
| `cargo hello Kim` | `cargo-hello`, `hello`, `Kim` |
| `cargo-hello Kim` | `cargo-hello`, `Kim` |

## The line through this chapter

| Stage | What happens | Easy to miss |
|---|---|---|
| developing | `cargo run`. dev profile | a panic seen here belongs to dev |
| publishing | `cargo publish` | it cannot be taken back |
| installing | `cargo install`. release profile | what users get is another build |
| running | the binary on `$PATH` | arguments differ with how it was called |

## Reviewer's checkpoints

- **A tool distributed through `cargo install`.** Was it checked as a release build? Does it lean on `debug_assert!` or on arithmetic that can overflow?
- **A program meant to be a cargo subcommand.** Was it run both as `cargo <name>` and directly?
- **A crate name you are told to install.** `cargo install` fetches someone else's code and has you compile and run it with the permissions of your account. Check the spelling of the name and where it comes from.
- **"I installed it and it does not run."** Is `$HOME/.cargo/bin` in `$PATH`?
