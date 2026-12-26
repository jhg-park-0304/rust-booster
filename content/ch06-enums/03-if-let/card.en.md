## The one-line model

**`if let` and `let else` are a shortened `match` that takes out a single case.** As much as they shorten, they also drop the check that asks whether the remaining cases were all handled.

## `if let`

```rust
match limit {
    Some(max) => println!("max {max}"),
    _ => (),
}

// means the same
if let Some(max) = limit {
    println!("max {max}");
}
```

- The pattern is on the left of the `=` and the value on the right. It is not a comparison; it means "try the value against the pattern".
- When it fits, the names in the pattern receive values and the block runs. Those names are usable **only inside the block**.
- When it does not fit, nothing happens. With an `else`, **every** case that does not fit goes there.
- Like `if`, it is an expression: `let n = if let Some(x) = limit { x } else { 0 };`

## `let else`

```rust
fn describe(age: Option<u32>) -> String {
    let Some(age) = age else {
        return String::from("unknown");
    };
    // from here on age is a u32
    ...
}
```

- When it fits, the names in the pattern are usable in **all the code after it**.
- When it does not, the `else` block runs. That block **has to leave**, through one of `return`, `break`, `continue` or `panic!`.
- The resulting shape is "send the failing cases out first, then write the working case on without indentation".

## Which of the three to use

| | Use it when | The remaining cases |
|---|---|---|
| `match` | each case needs something different. Or every case must be handled | must all be written for it to compile |
| `if let` | only one case has anything to do | are ignored, or lumped into one `else` |
| `let else` | only one case carries on and the rest end | leave in the `else` |

For a type like `Option`, with two variants and no more to come, `if let` and `let else` fit well. When using them on an enum of your own, remember that the `else` also receives **variants added in the future**.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `if let P = v { ... }` | runs the block when `v` fits `P` |
| `if let P = v { ... } else { ... }` | every case that does not fit goes to the `else` |
| `let P = v else { return ...; };` | carries on when it fits, otherwise leaves in the `else` |
| `if let Some(n) = &name` | tries a borrow against the pattern. `n` is a reference and `name` stays |

## Reviewer's checkpoints

- **An `if let` with no `else`.** When it does not fit, it silently does nothing. Check whether that is intended or a case left unhandled.
- **`if let ... else` on an enum of your own.** Check that every variant landing in the `else` belongs to that behaviour, and would still belong after a variant is added.
- **The value an `else` of a `let else` returns.** If it returns `0`, an empty string or `false` and ends, check whether the caller can tell that there was no value.
- **`if let` nested several deep.** Check whether it can be flattened into a few `let else` lines.
- **Does `if let Some(x) = value` take the value?** If `value` is used again later, it has to be `= &value`.
