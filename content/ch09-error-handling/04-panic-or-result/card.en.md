## The one-line model

**Return a `Result` for a failure the caller can deal with, and panic for a failure that means the code is wrong.** When it is not clear which it is, use `Result`.

## How to choose

| Question | panic | `Result` |
|---|---|---|
| Why did it fail? | a bug in the code: a promise that should hold was broken | outside circumstances: input, a file, the network |
| Can the caller do anything? | no: the code has to be fixed | yes: ask again, skip it, tell the user |
| How often does it happen? | it must not happen | it happens in normal use |

Given a `Result`, the caller can choose a panic with `unwrap()`. The caller of a function that panics has no choice. That is why `Result` is the default.

## Where `unwrap()` and `expect()` are fine

| Place | Why |
|---|---|
| examples and experiments | error handling is not the point |
| tests | a failure there should fail the test |
| where the code shows it cannot fail | the value is written in the code |

```rust
let home: IpAddr = "127.0.0.1".parse().expect("hardcoded address is valid");
```

The type of `parse` is a `Result`, but this string never changes. In an `expect` like this one, write **why it cannot fail**. If the value comes from user input or a file, the same line is a bug.

## Leaving the check to a type

Instead of checking the range of a value again in every function, have a type that can only be made from a value that passed the check.

```rust
pub struct Percent {
    value: u32,
}

impl Percent {
    pub fn new(value: u32) -> Result<Percent, String> {
        if value > 100 {
            return Err(format!("{value} is over 100"));
        }
        Ok(Percent { value })
    }

    pub fn value(&self) -> u32 {
        self.value
    }
}
```

A function that takes a `Percent` need not check that it is between 0 and 100. Holding a `Percent` is the evidence that the check was passed. Passing a bare `u32` does not compile.

The guarantee holds **only while the field is private.** As in chapter 7, with a `pub` field code outside the module can write `Percent { value: 150 }` and skip the check in `new`.

## May a checking `new` panic?

| The value coming into `new` | What `new` should do |
|---|---|
| comes from user input, a file or the network | return a `Result` |
| was computed by the code, and out of range means a bug | it may panic; say so in the documentation |

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `x.expect("reason")` | an `unwrap()` that states why it is thought unable to fail |
| `/// # Panics` | the place in a doc comment for the conditions under which the function panics |
| `debug_assert!(condition)` | an `assert!` that is checked in debug builds only |

## The reviewer's checkpoints

- **For every `unwrap()` and `expect()`, look at where the value came from.** A value written in the code is fine; for a value from outside, change it to a `Result`.
- **The message of an `expect`.** Check that it says why it cannot fail. "failed to parse" is not a reason.
- **The range a function assumes.** If the body assumes something like "percent is at most 100", find who checks that. See whether it can be moved into a type.
- **The fields of a checking type.** With a `pub` field the check can be skipped.
- **A default put in to remove a panic.** Carrying on with a wrong value can be worse than stopping.
- **A panic in a function other code calls.** The whole program using it dies. Check that the conditions are in its documentation.
