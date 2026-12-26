## The one-line model

**A `Result<T, E>` returns "a `T` on success, an `E` on failure" as one value.** That the function can fail shows in its return type, and getting the value out means dealing with the failure case.

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

It has the same shape as `Option`. In place of `None` there is `Err(e)`, which carries **why it failed**.

## Making one

```rust
fn half(n: u32) -> Result<u32, String> {
    if n % 2 != 0 {
        return Err(format!("{n} is odd"));
    }
    Ok(n / 2)
}
```

A successful value is wrapped too, in `Ok(...)`. A success with no value to return is `Ok(())`, and the type of such a function is `Result<(), E>`.

## Handling one

| Code | When it is `Ok(v)` | When it is `Err(e)` |
|---|---|---|
| `match r { Ok(v) => ..., Err(e) => ... }` | first arm | second arm |
| `if let Ok(v) = r { ... }` | runs | skipped; `e` is dropped |
| `r.unwrap()` | `v` | **panic**, with `e` in the message |
| `r.expect("reason")` | `v` | **panic**, with the reason and `e` |
| `r.unwrap_or(d)` | `v` | `d`; `e` is dropped |
| `r.ok()` | `Some(v)` | `None`; `e` is dropped |
| `r.is_ok()`, `r.is_err()` | `true`, `false` | `false`, `true` |

## The type of the error

What goes in the `E` position decides what the caller can do.

| `E` | What the caller can do |
|---|---|
| `String` | show the message; acting differently per kind is hard |
| an enum of your own | handle each kind differently with `match` |
| an error type from the standard library | use the methods that type offers |

```rust
enum AgeError {
    NotANumber,
    TooOld(u32),
}
```

## `Result`s from the standard library

| Code | Type |
|---|---|
| `"42".parse::<i32>()` | `Result<i32, ParseIntError>` |
| `u8::try_from(300)` | `Result<u8, TryFromIntError>` |
| `std::fs::read_to_string("a.txt")` | `Result<String, std::io::Error>` |

`parse` is strict. With a space attached, as in `" 8"`, it fails. Call `trim()` first.

## A `Result` that is not used

```rust
save(&data);
```

If `save` returns a `Result` and nothing receives it, rustc warns "unused `Result` that must be used". It means nobody checked whether it failed. Writing `let _ = save(&data);` makes the warning go away, and the error with it.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `text.parse::<i32>()` | read `text` as an `i32`; `::<i32>` picks the type to read |
| `let n: Result<i32, _> = text.parse();` | the same thing, with the type written on the variable |
| `Ok(())` | a success with no value to return |
| `Err(_)` | a pattern that takes any error and does not use its value |
| `format!("bad: {x}")` | builds a `String` the way `println!` builds its output |

## The reviewer's checkpoints

- **`unwrap()` and `expect()`.** As with `Option`: what guarantees it is `Ok`?
- **Places where the error is dropped.** These are `unwrap_or(default)`, `.ok()`, `if let Ok`, `Err(_) => {}` and `let _ =`. Check that the fact of the failure really is not needed.
- **The value after a failure.** Where does a result computed from the default go? Into a total, a save or a bill, a wrong value goes in quietly.
- **The error type.** If the caller has to tell kinds of failure apart and the type is `String`, it ends up comparing message text.
- **What the error carries.** Can the caller tell which value failed, and at which position?
