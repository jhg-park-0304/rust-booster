In Python an exception travels upward with nothing written.

```python
def add(a, b):
    x = int(a)
    y = int(b)
    return x + y
```

If `int(a)` fails, `add` ends there and the `ValueError` goes to the caller. The code shows none of that. Knowing which lines can end the function early means knowing every function it calls.

For the same behaviour in Rust, a `?` is written on each line.

```rust
fn add(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x = a.parse::<i32>()?;
    let y = b.parse::<i32>()?;
    Ok(x + y)
}
```

| | Python | Rust |
|---|---|---|
| pass an error up | write nothing | `?` |
| lines where the function can end early | nearly every line | `?`, `return`, and lines that can panic |
| sign that the function can fail | none | `Result` in the return type |
| pass it up with added explanation | `raise AppError(...) from e` | build a new error in a `match` |
| if nobody ever catches it | a traceback, exit code 1 | `main` ends with an `Err`: one line `Error: ...`, exit code 1 |

One thing is the same and one differs.

**The same:** neither undoes anything. In Python, if the line after `balance -= amount` raises, `balance` stays reduced. Returning at a `?` in Rust is no different. In Rust the `?` is visible at that spot, which makes it easier to find.

**Different:** a Python traceback tells you the file and line of the failure automatically. A Rust `Result` is only a value and remembers no location. From `Error: ParseIntError { kind: InvalidDigit }` alone there is no telling which item of which input was wrong. Whatever is needed has to be put into the error value by the code that makes the error.
