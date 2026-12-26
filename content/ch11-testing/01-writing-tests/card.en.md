## The one-line model

**A test is a function that passes if it finishes without panicking.** Rust does not judge on its own whether the right value came back. Making the test panic when something is wrong is the job of whoever wrote it, and the `assert!` family of macros does that job.

```rust
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two_numbers() {
        assert_eq!(add(2, 3), 5);
    }
}
```

| Code | What it does |
|---|---|
| `#[test]` | marks the function right below as a test. `cargo test` runs only functions with this mark |
| `#[cfg(test)]` | compiles the item right below only when building for `cargo test`. It is not part of `cargo build` |
| `mod tests` | an ordinary module that holds the tests. The name is a convention |
| `use super::*;` | brings in every name of the outer module. Without it `add` is not in scope |

`cargo test` writes one line per test. `tests::adds_two_numbers` is the test's name with its module path.

```text
running 1 test
test tests::adds_two_numbers ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
```

## Three macros that check

| Macro | Panics when | What it shows on failure |
|---|---|---|
| `assert!(cond)` | `cond` is `false` | the condition, as written |
| `assert_eq!(a, b)` | `a != b` | both values, as `left` and `right` |
| `assert_ne!(a, b)` | `a == b` | both values, as `left` and `right` |

`assert_eq!` and `assert_ne!` compare two values and print them, so the type needs `PartialEq` and `Debug`. For a struct of your own, add `#[derive(PartialEq, Debug)]`.

All three take an optional message at the end, written the way `format!` is.

```rust
assert!(diff < 1e-9, "off by {diff}");
```

## Reading a failure

```text
---- tests::partial_page stdout ----

thread 'tests::partial_page' panicked at src/lib.rs:16:9:
assertion `left == right` failed
  left: 2
 right: 3
```

| Line | How to read it |
|---|---|
| `tests::partial_page` | the name of the test that failed |
| `src/lib.rs:16:9` | where it panicked. Usually the `assert` line, but it can be inside the function the test called |
| `left` | the value of the **first** argument of `assert_eq!` |
| `right` | the value of the **second** argument |

Rust has no rule that the expected value goes first. That is why the names are `left` and `right`, not expected and actual. Which side is the value the code produced is decided by looking at the `assert_eq!` line.

## What passing tells you

| Test body | Result |
|---|---|
| every `assert` holds | passes |
| no `assert` at all; it only calls the function | **passes**. Nobody looked at what came back |
| no `assert`, but the function it calls panics | fails |
| several `assert`s and the first one is false | fails. The ones after it never run |

Passing means "there was no panic in the cases written down". It says nothing about the cases nobody wrote.

## Syntax you need to read this

| Code | How to read it |
|---|---|
| `#[test]` | an attribute. Like `#[derive(...)]`, it applies to the item right below |
| `assert!(!valid_name("ab"))` | passes when `valid_name("ab")` is `false` |
| `assert_eq!(a, b, "message {}", x)` | from the third argument on, a message printed along with a failure |
| `50_000` | the same as `50000`. The `_` is a separator for the reader |

## Reviewer's checkpoints

- **Is there an `assert`?** A test that calls a function and only prints always passes. The number of passing tests is not the number of things checked.
- **Is the boundary there?** Checking "50,000 or more" takes both 49,999 and 50,000. The difference between `>` and `>=` shows at that one value only.
- **When it fails, which side is wrong?** A failure only says that the code and the test disagree. Compare both against the requirement to decide which one to fix.
- **Is an `f64` compared with `==`?** `0.1 + 0.2` is not `0.3`. Check that the difference is small enough.
- **`assert!(a == b)` or `assert_eq!(a, b)`?** The verdict is the same, but on failure `assert!` does not show the two values.
