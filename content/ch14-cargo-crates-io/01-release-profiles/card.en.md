## The one-line model

**A profile is a name for a set of settings handed to the compiler. With the same source, a different profile gives a different program.**

cargo comes with two profiles.

| Command | Profile | Output | Purpose |
|---|---|---|---|
| `cargo build`, `cargo run`, `cargo test` | `dev` | `target/debug/` | development. You build often |
| `cargo build --release`, `cargo run --release` | `release` | `target/release/` | shipping. Built once, run many times |

When a build finishes, cargo tells you which profile it was.

```text
$ cargo build
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.00s
$ cargo build --release
    Finished `release` profile [optimized] target(s) in 0.32s
```

## What is inside a profile

A profile is several settings that are independent of each other. This lesson reads three of them.

| Setting | What it decides | dev | release |
|---|---|---|---|
| `opt-level` | optimization level, 0 to 3 | 0 | 3 |
| `debug-assertions` | whether `debug_assert!` checks | true | false |
| `overflow-checks` | whether integer overflow panics | true | false |

The higher `opt-level` is, the longer compiling takes and the faster the program runs. During development a quick build matters; when shipping, a quick program matters. The defaults come from that difference.

## Changing them in Cargo.toml

Only the settings written in a `[profile.*]` section override the defaults. What is not written stays as it was.

```toml
[profile.dev]
opt-level = 1

[profile.release]
overflow-checks = true
```

These settings raise dev's optimization by one step and check for overflow in release too. Changing one setting does not bring the others along. A dev build with `opt-level` raised to 3 still has the overflow check on.

## What changes besides speed

Everyone knows release is fast. What gets missed in review is **code whose behavior changes.**

```rust
let total: u8 = a + b;                    // and past 255?
debug_assert!(percent <= 100);            // and past 100?
```

| Code | dev | release |
|---|---|---|
| `a + b` that overflows | panic | carries on with the wrapped value |
| a false `debug_assert!` | panic | nothing happens |
| a false `assert!` | panic | panic |

Both **stop in dev and carry on with a wrong value in release.** Developers run the dev build and users get the release binary, so the problem is visible to the developer and happens quietly for the user.

## Addition that does not lean on the profile

For a calculation that can overflow, use a method that gives the same answer in either profile.

| Method | On overflow | Where it fits |
|---|---|---|
| `checked_add` | `None` | overflow must be treated as an error: amounts, quantities |
| `wrapping_add` | the wrapped value | wrapping is what you mean: hashes, checksums |
| `saturating_add` | the maximum | stopping at the end is what you mean: volume, progress |

`sub` and `mul` have methods with the same names.

## Reviewer's checkpoints

- **"I checked it with `cargo run`."** That is the dev build. What ships is the release build.
- **Code that checks a value from outside with `debug_assert!`.** In release that line is not there. Input is validated with `if` and `Result`.
- **Code that computes amounts, quantities or lengths with `+` and `*`.** Can it overflow? What should happen when it does?
- **A change to `[profile.*]` in `Cargo.toml`.** Behavior changes without one line of source changing. Do not skip it in the diff.
- **CI that only runs `cargo test`.** Behavior that appears only in release is not tested.
