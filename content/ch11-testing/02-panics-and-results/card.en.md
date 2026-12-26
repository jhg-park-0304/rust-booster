## The one-line model

**Test the failing path too. There are two ways.** When a function rejects by panicking, use `#[should_panic]`; when it rejects with a `Result`, check the `Err` it returns.

The rule of the previous lesson was "it passes unless it panics". The two things in this lesson change that rule.

| Shape of the test | Passes when | Fails when |
|---|---|---|
| `#[test] fn t()` | it finishes without a panic | it panics |
| `#[test] #[should_panic] fn t()` | **it panics** | it finishes without a panic |
| `#[test] fn t() -> Result<(), E>` | it returns `Ok(())` | it returns an `Err`, or panics |

## `#[should_panic]`

```rust
pub fn percent(value: u32) -> u32 {
    if value > 100 {
        panic!("percent must be at most 100, got {value}");
    }
    value
}

#[test]
#[should_panic]
fn rejects_150() {
    percent(150);
}
```

This test passes if its body panics **anywhere, for any reason**. It does not tell apart a panic from the check in `percent` and a panic from some other bug before it.

Adding `expected` checks the panic message as well.

```rust
#[test]
#[should_panic(expected = "at most 100")]
fn rejects_150() {
    percent(150);
}
```

| | Passes on |
|---|---|
| `#[should_panic]` | any panic |
| `#[should_panic(expected = "at most 100")]` | a panic whose message **contains** `at most 100` |

`expected` may be a part of the message; it need not be all of it. When the message differs, the failure looks like this.

```text
note: panic did not contain expected string
      panic message: "attempt to divide by zero"
 expected substring: "too many scores"
```

## Tests that return a `Result`

```rust
#[test]
fn reads_8080() -> Result<(), String> {
    let port = parse_port("8080")?;
    assert_eq!(port, 8080);
    Ok(())
}
```

When a test returns a `Result`, its body can use `?`. If an `Err` comes up, `?` returns it as it is and the test fails. The output shows the value inside the `Err`.

```text
---- tests::reads_zero stdout ----
Error: "port 0 is reserved"
```

`#[should_panic]` and a test that returns a `Result` cannot be combined. rustc rejects it with "functions using `#[should_panic]` must return `()`".

## Checking that an `Err` comes back

Whether a function that returns a `Result` **rejects** correctly is checked through the value it returns, not with `should_panic`.

| Code | What it checks |
|---|---|
| `assert!(parse_port("http").is_err());` | that it is an `Err`. Which `Err` is not looked at |
| `assert_eq!(parse_port("0"), Err(String::from("port 0 is reserved")));` | that it is exactly this `Err` |
| `assert_eq!(parse_port("0").unwrap_err(), "port 0 is reserved");` | takes the `Err` out and compares. Had it been `Ok`, this panics |

`unwrap()` and `unwrap_err()` are common in tests. They panic when the other side comes up, and a panic is a failure.

## Syntax you need to read this

| Code | How to read it |
|---|---|
| `#[should_panic]` | one more attribute, placed under `#[test]` |
| `expected = "..."` | text that the panic message must contain |
| `-> Result<(), String>` | nothing to give on success (`()`), a `String` on failure |
| `Ok(())` | "success", written at the end of the test |
| `.unwrap_err()` | takes the value out of an `Err`. Panics on an `Ok` |

## Reviewer's checkpoints

- **Does `#[should_panic]` have `expected`?** Without it, any panic passes. Another bug, such as an index error in the setup or a division by zero, makes the test pass.
- **Where does it panic?** When the body of a `should_panic` test is long, a panic before the call under test passes too. The shorter the body, the better.
- **Check the other side of the boundary as well.** If "above 100 is rejected" is tested, "100 is accepted" must be there too. That one is an ordinary test, **not** a `should_panic` one.
- **Is `is_err()` enough?** For a function that rejects for several reasons, rejecting for the wrong one still passes. Compare which `Err` it is.
- **Panic or `Result`?** When the caller can deal with the failure, the function should return a `Result`, and a test that compares the `Err` is the more exact one.
