Python has the same distinction, by convention: `assert` for an internal assumption that broke, an exception for a failure the caller will deal with. The difference is that in Rust the distinction **is written in the types**.

| Kind of failure | Python | Rust |
|---|---|---|
| a bug in the code | `assert`, or an exception nobody catches | panic |
| a failure for the caller to deal with | `raise ValueError(...)` | `Err(...)` |
| where the difference shows | documentation and convention | the function's return type |

A class that checks its value is commonly written like this in Python.

```python
class Percent:
    def __init__(self, value):
        if value > 100:
            raise ValueError(f"{value} is over 100")
        self.value = value

p = Percent(50)
p.value = 150       # no error
```

The check in `__init__` runs once, on creation. After that anyone can change `p.value`, so a function handed a `Percent` cannot trust the value to be at most 100. Preventing that takes a `property` or a dataclass with `frozen=True`, and ways round those remain.

In Rust, with a private field, code outside the module can neither change the value nor make one without going through `new`. It does not compile. That is why a function taking a `Percent` does not check again.

The Python habit of "try it first and catch the failure" changes on the way over too.

| Python | Rust |
|---|---|
| `try: n = int(s)` `except ValueError: n = 0` | `let n = s.parse().unwrap_or(0);` |
| `n = int(s)`, expecting something above to catch it | `let n = s.parse()?;` |
| `n = int(s)`, and dying on failure is fine | `let n = s.parse().expect("...");` |

In Python the second and third are **the same code**; what it means depends on who catches it higher up. In Rust the three are different code, and which one was chosen shows on that line.
