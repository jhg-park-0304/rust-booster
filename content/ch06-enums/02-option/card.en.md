## The one-line model

**A value that may be absent has the type `Option<T>`, which is a different type from `T`.** To use the value inside, the absent case has to be handled first.

## `Option`

```rust
enum Option<T> {
    None,
    Some(T),
}
```

It is an ordinary enum defined in the standard library. `<T>` is a slot for the type that goes inside, as in `Option<i32>` and `Option<String>`. It is used so often that `Some(5)` and `None` are written without `Option::`.

Rust has no null. A value written as `i32` is always a number, and one written as `String` is always a string. If it may be absent, the type becomes `Option<...>`, and that fact **shows in the signature.**

```rust
fn find(text: &str, c: char) -> Option<usize>     // may not find it
fn connect(host: &str, timeout: Option<u32>)      // the timeout can be left out
```

## Ways to get the value out

| Code | For `Some(n)` | For `None` |
|---|---|---|
| `match x { Some(n) => ..., None => ... }` | the first arm | the second arm |
| `x.unwrap_or(0)` | `n` | `0` |
| `x.unwrap()` | `n` | **panic** |
| `x.expect("reason")` | `n` | **panic**, with the reason in the message |
| `x.is_some()` / `x.is_none()` | `true` / `false` | `false` / `true` |

`unwrap()` is a declaration that the program may die if this is `None`.

## Wrapping and unwrapping are never automatic

```rust
fn half(n: i32) -> Option<i32> {
    if n % 2 == 0 { Some(n / 2) } else { None }
}
```

Returning an `i32` where the return type is `Option<i32>` means wrapping it in `Some(...)` by hand. So wherever `Some` and `None` appear is where present and absent values are made.

## Catch-all and `_`

```rust
match roll {
    3 => add_hat(),
    7 => remove_hat(),
    other => move_by(other),    // everything else. The value arrives as other
}

match roll {
    3 => add_hat(),
    _ => (),                    // everything else. The value is unused and nothing happens
}
```

- A pattern that is only a name, and `_`, fit anything. Put them **at the bottom**.
- They are required when matching on a type with endless values, such as numbers or strings.
- With `_` on an enum, **a variant added later silently goes to that arm.** The check that caught missing cases is switched off.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `Option<i32>` | an `i32` that is there or not |
| `Some(5)` / `None` | a present value / an absent value |
| `x.unwrap()` | take it out. Panic if absent |
| `x.unwrap_or(d)` | take it out. `d` if absent |
| `_ => ...` | everything else |
| `()` | unit. In an arm it means "do nothing" |

## Reviewer's checkpoints

- **`unwrap()` and `expect()`.** What guarantees a `Some`? Is that guarantee visible in the same function? For a value that came from user input, a file or the network, there is none.
- **`unwrap_or(default)`.** Once the default is filled in, the fact that there was no value is gone. Check that this is not a case where the two must be told apart, such as a score of `0` and no answer.
- **`_` where an enum is matched.** Check which arm a newly added variant goes to, and whether that behaviour is the safe one.
- **A return type that is not an `Option`.** Check whether a function that can fail returns `0`, `-1` or an empty string to mean "nothing".
- **`match x` and `match &x`.** Check whether an `Option<String>` is used again after being matched.
