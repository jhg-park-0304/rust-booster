## The one-line model

**`cargo test` compiles and runs the examples inside `///`. When the documentation disagrees with the code, a test fails.**

```rust
/// Adds one to the number given.
///
/// # Examples
///
/// ```
/// let arg = 5;
/// let answer = my_crate::add_one(arg);
///
/// assert_eq!(6, answer);
/// ```
pub fn add_one(x: i32) -> i32 {
    x + 1
}
```

`///` comments are written in Markdown, and `cargo doc` turns them into HTML documentation. `cargo doc --open` opens the result in a browser.

## Two kinds of documentation comment

| Form | Attaches to | Where it is written |
|---|---|---|
| `///` | the item that **comes right after** | above a function, struct, enum or field |
| `//!` | the item that **contains** the comment | at the very top of `src/lib.rs` or a module file. Describes the crate or module as a whole |

To the compiler `///` is an attribute. `/// text` is the same as `#[doc = "text"]`. That is why it goes **above** an item, like `#[derive]`, and cannot go before an expression inside a function body. For remarks inside a body, use `//`.

## Commonly used sections

| Section | What goes in it |
|---|---|
| `# Examples` | usage examples |
| `# Panics` | when this function panics |
| `# Errors` | for a function returning `Result`, which errors come out when |
| `# Safety` | for an `unsafe` function, what the caller must uphold |

## Examples are tests

After the unit tests, `cargo test` has a `Doc-tests` stage that runs the code blocks of the documentation one by one.

```text
   Doc-tests my_crate

running 1 test
test src/lib.rs - add_one (line 5) ... ok
```

The name is made from the file, the item the documentation belongs to, and the number of the line the code block starts on.

A doc test is compiled **outside** the crate. Each example becomes a small program that uses this crate as a dependency.

| | unit test | doc test |
|---|---|---|
| Where it stands | inside the crate | outside the crate, where a user stands |
| How names are written | `use super::*;` | `my_crate::add_one(...)` |
| Private items | usable | not usable |
| Fails to compile | nothing builds | that one example is `FAILED` |

## Marks on a code block

The word after the opening ```` ``` ```` decides how the example is treated. The Book does not cover these, but you meet them as soon as you read someone else's crate.

| Mark | Compiled | Run | Result line |
|---|---|---|---|
| (none) | yes | yes | `ok` or `FAILED` |
| `should_panic` | yes | yes. Passes if it panics | `- should panic ... ok` |
| `no_run` | yes | **no** | `- compile ... ok` |
| `ignore` | **no** | **no** | `ignored` |
| `text` | not Rust code. Not in the list of tests | | |

The `assert_eq!` in an example marked `no_run` or `ignore` never runs. It does not fail even when the number is wrong.

## What doc tests do not look at

A doc test checks **the inside of the code block** and no further.

- The sentences outside the block. "Panics when over 100" stays as it is after the function is changed to return an `Err`.
- The contents of blocks marked `ignore`, `no_run` or `text`.
- Functions with no example.

## Reviewer's checkpoints

- **A diff that changes the return type of a public function, or how it fails.** Did the `///` above it change too? Do `# Panics` and `# Errors` describe today's behavior?
- **`ignore` and `no_run`.** Why are they there? Were they added to switch off an example that was failing?
- **"test result: ok".** Read the `ignored` count and the `- compile` marks.
- **A failing doc test.** Is the code wrong, or the documentation? Decide which to fix first.
- **An example in the documentation of a private function.** It cannot be called from outside the crate, so it does not compile.
