## The one-line model

**Where a test lives decides what that test can see.**

| | Unit test | Integration test |
|---|---|---|
| Where | inside `src/`, in the `mod tests` of the file it checks | the package's `tests/` directory |
| Crate | part of the library crate | each file is a separate crate |
| What it can see | everything, private items included | only what is `pub` |
| How it imports | `use super::*;` | `use pricing::total;` |
| What it checks | does one part behave correctly | does it behave correctly when put together the way an outside user would |

```text
pricing
├── Cargo.toml
├── src
│   └── lib.rs          unit tests live here, in #[cfg(test)] mod tests
└── tests
    ├── checkout.rs     an integration test crate
    ├── refunds.rs      an integration test crate
    └── common
        └── mod.rs      helpers shared by the two files
```

## Unit tests: `#[cfg(test)]` and private functions

```rust
fn apply_coupon(sum: u32, coupon: u32) -> u32 { ... }   // private

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn coupon_larger_than_sum() {
        assert_eq!(apply_coupon(500, 800), 0);
    }
}
```

`#[cfg(test)]` says "compile this module only for `cargo test`". What `cargo build` produces contains no test code.

`mod tests` is a child module of this file. By the rule from chapter 7 a child can see its parent's private items. That is why a unit test can call `apply_coupon` directly although it is not `pub`.

## Integration tests: the eyes of an outside crate

A file in `tests/` is **another crate that uses `pricing` as a dependency**. It stands where a user of this library stands.

```rust
use pricing::total;          // works, it is pub
use pricing::apply_coupon;   // error[E0603]: function `apply_coupon` is private
```

Nothing in `tests/` is marked `#[cfg(test)]`. Cargo compiles this directory only for `cargo test`.

## Each file in `tests/` is one crate

| Fact | Consequence |
|---|---|
| Each file is compiled separately | the output has one section per file, such as `Running tests/checkout.rs` |
| They are different crates | a function in one file cannot be called from another |
| Every `.rs` file directly under `tests/` is a test crate | creating `tests/common.rs` adds a section that says `running 0 tests` |

Shared helpers go in `tests/common/mod.rs`. Subdirectories are not treated as test crates. Every file that uses them has to say `mod common;`. The files are separate crates, so `mod common;` in one file does nothing for another.

## A package with only a binary crate

With `src/main.rs` and no `src/lib.rs`, an integration test has no crate to `use`. A binary crate cannot be used by other crates.

```text
error[E0432]: unresolved import `greeter`
```

So the logic goes in `src/lib.rs`, and `src/main.rs` stays a short piece of code that only calls it. The project in chapter 12 has this structure.

## The order cargo runs things in

`cargo test` runs its targets one after another: the unit tests, then each file in `tests/`, and the doc tests last.

| Command | What runs |
|---|---|
| `cargo test` | everything, in order. **After a failure in one target, the targets after it do not run** |
| `cargo test --no-fail-fast` | everything to the end, failures or not |
| `cargo test --lib` | the unit tests only |
| `cargo test --test checkout` | `tests/checkout.rs` only |

When one unit test fails, the output ends there. The integration tests have neither passed nor failed. They did not run.

## Reviewer's checkpoints

- **Did an item become `pub` because of a test?** Making an internal function `pub` so that `tests/` can call it grows the public API. Checking internals is the job of unit tests.
- **Does the integration test follow a user's path using only the `pub` API?** If it calls internal functions one by one, it does the work of the unit tests a second time.
- **Is there logic in `main.rs`?** If so, integration tests cannot reach that logic.
- **Where did the failure output end?** If no `Running tests/...` section is visible, those tests did not run.
- **Was the result produced with `--test <name>` or `--lib`?** It says nothing about tests outside that target.
