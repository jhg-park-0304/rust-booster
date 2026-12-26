## The one-line model

**`?` means "take the value out if it is `Ok`, and if it is an `Err`, return that error from this function right now".** Every place where the function can end early shows a `?`.

```rust
let n = text.parse::<i32>()?;
```

That one line does the same as these four.

```rust
let n = match text.parse::<i32>() {
    Ok(n) => n,
    Err(e) => return Err(e),
};
```

The failure is not dealt with here; it is handed to the caller. The caller may hand it on again with `?`, or deal with it in a `match`.

## Where `?` can be used

`?` contains a `return`, so it has to agree with **the return type of the function**.

| Expression carrying the `?` | Return type of the function | |
|---|---|---|
| `Result<T, E>` | `Result<U, E>` | works |
| `Option<T>` | `Option<U>` | works; on `None` it returns `None` |
| `Option<T>` | `Result<U, E>` | does not work; turn it into a `Result` with `.ok_or(error)?` |
| `Result<T, E>` | `Option<U>` | does not work; turn it into an `Option` with `.ok()?` |
| anything | a type such as `u32` or `()` | does not work |

## When the error types differ

`?` tries to convert the error it received into the function's error type. If no conversion is defined, it does not compile.

| Way | Code |
|---|---|
| make the function's error type agree | `-> Result<i32, ParseIntError>` |
| convert it yourself with `match` | `Err(e) => return Err(format!("bad: {e}"))` |
| use a type that holds any error | `-> Result<i32, Box<dyn Error>>` |

`Box<dyn Error>` means "anything at all, as long as it is an error". `?` can then be used on different error types together; in exchange, the caller cannot split the kinds apart with `match`. `Box` and `dyn` come in later chapters.

## In `main`

```rust
fn main() -> Result<(), ParseIntError> {
    let n = "x".parse::<i32>()?;
    println!("{n}");
    Ok(())
}
```

When `main` ends with an `Err`, `Error: ParseIntError { kind: InvalidDigit }` is printed to stderr and the exit code is 1, not the 101 of a panic.

## What `?` does not do

- **It does not undo.** Lines run before the `?` stay run. Returning at a `?` after changing a value leaves a half-finished state.
- **It does not add information.** It passes the error value on as it is. Which line or which input failed does not travel unless it is inside the error value.
- **It does not prevent a panic.** Inside a function that returns a `Result`, `v[i]` and `unwrap()` still panic.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `a()?.b()?` | return if `a()` fails; on success call `b()` on its value |
| `x.ok_or(e)` | an `Option` into a `Result`; `None` becomes `Err(e)` |
| `r.ok()` | a `Result` into an `Option`; the error is dropped |
| `use std::num::ParseIntError;` | the error type for a failed `parse` of an integer |
| `use std::error::Error;` | the name used in `Box<dyn Error>` |

## The reviewer's checkpoints

- **What was changed before a `?`.** At each `?`, ask what is left half-finished if the function returns here. Check that the order is "verify everything first, change afterwards".
- **`[]` and `unwrap()` inside a function that returns a `Result`.** The signature says it returns errors, and that line panics.
- **A `?` inside a loop.** The first failure ends the whole function. Check whether the requirement is to keep processing the rest.
- **What the passed-on error holds.** With several `?`s, can the caller tell which step failed?
- **An error that reaches `main`.** What the user sees is one line like `Error: ParseIntError { kind: InvalidDigit }`. Check that this is enough.
