The closest thing to `if let` in Python is an `if` using `:=` (the walrus), and the closest to `let else` is a guard at the top of a function.

```python
import re

def first_number(text):
    if (m := re.match(r"\d+", text)):       # similar to if let
        return int(m.group())
    return None

def describe(age):
    if age is None:                          # similar to let else
        return "unknown"
    return "adult" if age >= 18 else "minor"
```

| | Python | Rust |
|---|---|---|
| Checking and taking out | done separately. After `if x is not None:`, `x` is still the same variable | done at once. When the pattern fits, the value inside goes into a new name |
| Forgetting the check | shows up at run time | does not compile, since there is no way to take the value out |
| The type after a guard | unchanged at run time. Only the type checker narrows it | after a `let else` the type itself is `u32` |
| A guard that does not leave | execution carries on to the next line | compile error. The `else` has to leave |
| A name made in the condition | visible outside the `if` too | visible only inside the block of the `if let` |

A guard in Python is a **convention**. Leave the `return` out of `if age is None:` and only log something, and the program still runs, then hits a `TypeError` on the next line computing `None >= 18`. In a Rust `let else` the same mistake is a compile error.

One more difference is `if x:`. This common Python way of checking that a value is there treats `0` and the empty string as false too. Rust's `if let Some(n) = x` fits `Some(0)`.
