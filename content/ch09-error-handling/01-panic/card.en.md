## The one-line model

**A panic declares "it is not safe to go on from here".** It leaves a message and stops on the spot, and the caller gets no value back.

## What happens on a panic

1. A message and a location (`file:line:column`) are printed to stderr.
2. The functions called so far are walked back through and their values are cleaned up. This is called unwinding.
3. If it happened on the main thread, the process ends with exit code 101.

Code after the panicking line does not run. What was done before it is not undone: lines already printed, content written to a file and values already changed all stay.

With `panic = "abort"` under `[profile.release]` in `Cargo.toml`, the program ends at once without the clean-up.

## Code that panics

Gathering what has come up so far:

| Code | Panics when | The side that does not panic |
|---|---|---|
| `v[i]`, `&v[a..b]` | out of range | `v.get(i)`, `v.get(a..b)` |
| `&s[a..b]` | out of range, or not on a character boundary | `s.get(a..b)` |
| `map[&k]` | the key is missing | `map.get(&k)` |
| `x.unwrap()`, `x.expect("...")` | it is `None` | `match`, `if let`, `unwrap_or` |
| integer `a / b`, `a % b` | `b` is 0. `i32::MIN / -1` panics too | `a.checked_div(b)` |
| integer `a + b`, `a - b`, `a * b` | overflow, **in a debug build only** | `checked_add`, `saturating_sub` and so on |
| `panic!`, `assert!`, `unreachable!`, `todo!` | the code raises it itself | |

Division of floats (`f64`) does not panic. `1.0 / 0.0` is `inf` and `0.0 / 0.0` is `NaN`.

## Reading the message

```text
thread 'main' (12345) panicked at src/main.rs:3:10:
index out of bounds: the len is 2 but the index is 2
```

`src/main.rs:3:10` on the first line is where it panicked, and the second line is why. The location is the line that **raised** the panic, not the line that produced the wrong value. The bad index may have been passed in from another function.

Who called that function shows up when the program is run again with `RUST_BACKTRACE=1`.

```text
   6: main::nth_word
             at ./src/main.rs:3:10
   7: main::initial
             at ./src/main.rs:7:5
   8: main::main
             at ./src/main.rs:11:20
```

The top is where it panicked, and each line further down is a caller. The lower numbers are lines inside the standard library, so start reading at **the first line that is in your own file**.

## A panic is not an exception

A panic is not made to be caught so that the program can carry on. A failure the caller is supposed to deal with is reported through the return value, not through a panic. That is `Result`, in the next lesson.

| Situation | What to use |
|---|---|
| Something that must not happen has happened: a bug in the code | panic |
| A failure that can happen: bad input, a missing file | `Result` |

## `panic!` fits where any type is expected

```rust
let c: char = match s.chars().next() {
    Some(c) => c,
    None => panic!("empty string"),
};
```

`panic!` ends without returning a value, so there is no error about mismatched types. The other way round, a function that promised a `u32` cannot leave through a bare `return;`. It has to return a value, panic, or change its return type.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `panic!("bad id {id}")` | panic with this message |
| `assert!(n > 0, "n is {n}")` | panic if the condition is false |
| `assert_eq!(a, b)` | panic, showing both values, unless `a == b` |
| `unreachable!()` | a statement that control cannot get here; panics if it does |
| `todo!()` | a place not written yet; panics when run |
| `a.checked_sub(b)` | an `Option`; `None` on overflow |
| `a.saturating_sub(b)` | on overflow, stops at the end value of the type |
| `a.wrapping_sub(b)` | on overflow, wraps round to the other end |

## The reviewer's checkpoints

- **Ask of every line that can panic:** what guarantees the condition does not occur, and is that guarantee visible in the same function?
- **Where the value came from.** If a value from user input, a file or the network can cause the panic, it is a bug.
- **State changed before the panic.** What was done before a panic stays done. Check whether a half-finished state is a problem.
- **`unreachable!()` and `_ => panic!()`.** Follow the conditions to confirm control really cannot get there. Once an earlier check changes, it can.
- **Integer arithmetic.** Overflow panics in a debug build and passes silently in a release build. Tests and production behave differently.
- **Division.** Check whether the divisor can be 0. A count, a length or a user-supplied value can.
