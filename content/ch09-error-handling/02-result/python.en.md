Python's `int("x")` raises `ValueError`. Nothing in the function's signature says so; you learn it from the documentation or by running it. Rust's `"x".parse::<i32>()` returns a `Result<i32, ParseIntError>`, and that type is the sign that it can fail.

| What it does | Python | Rust |
|---|---|---|
| report a failure | `raise ValueError("...")` | `return Err(...)` |
| handle a failure | `try: ... except ValueError: ...` | `match r { Ok(v) => ..., Err(e) => ... }` |
| ignore a failure | `except ValueError: pass` | `let _ = r;`, `r.ok()`, `r.unwrap_or(d)` |
| know what can fail | read the documentation or the body | look at the return type |
| if it is not handled | it travels up and, if nothing catches it, ends the program | the value cannot be taken out, so it does not compile |

```python
def total(cells):
    return sum(int(c) for c in cells)
```

That this function can raise `ValueError` shows only to someone who knows how `int` behaves. In Rust the same function either has `Result<i32, ...>` as its return type, or shows an `unwrap()` or an `unwrap_or(0)` in its body. Either way, how the failure was dealt with is written in the code.

`int` and `parse` accept different text.

| Input | Python `int(s)` | Rust `s.parse::<i32>()` |
|---|---|---|
| `"42"`, `"-7"`, `"+5"` | succeeds | succeeds |
| `" 8"` | 8 | fails |
| `"1_000"` | 1000 | fails |
| `"3.5"`, `""` | `ValueError` | fails |

Python's `int` accepts surrounding spaces and `_`. Rust's `parse` does not. For a value from user input or a file, write `s.trim().parse()`.

The Rust counterparts of `except ValueError: pass` come in several shapes. `unwrap_or(0)`, `.ok()` and `let _ =` are all short and easy to miss, so keep them on the list of things to look for in a review.
