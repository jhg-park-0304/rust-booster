Python's `typing` has counterparts. The names are similar, but in Python they mean something only when a type checker runs and have no effect on execution.

| Python | Rust | |
|---|---|---|
| `UserId = int` | `type UserId = u64;` | Another name. Neither stops anything |
| `UserId = NewType("UserId", int)` | `struct UserId(u64);` | Tells them apart |
| `NoReturn`, `Never` | `!` | A function that does not come back |
| None | `Sized`, `?Sized` | Every Python value is behind a pointer |

**`NewType` disappears at run time.**

```python
from typing import NewType
UserId = NewType("UserId", int)
OrderId = NewType("OrderId", int)

type(UserId(7))              # <class 'int'>
UserId(7) == OrderId(7)      # True
UserId(7) + OrderId(1)       # 8
```

mypy tells you when an `OrderId` is passed where a `UserId` is expected. But comparison and addition are inherited from `int`, so those are not stopped. Rust's newtype goes the other way. It **starts with no operations at all**, and you add only what is needed with `derive(PartialEq)` or `impl Add`.

**What `!` does, Python leaves to your eyes.**

```python
def parse_level(text):
    try:
        return int(text)
    except ValueError as e:
        print(f"bad level {text}: {e}")
    # falling through to here returns None
```

Only `print`, forget the `sys.exit()` or `raise`, and this function silently returns `None`. In Rust the type of that arm is `()`, so it does not compile.

**Why a type of unknown size is a problem.** A Python variable is always the address of an object, so keeping `"hi"` and a very long string in the same variable is no trouble. A Rust variable is the place where the value itself goes, so its size has to be known. Writing `&str` or `Box<dyn Trait>` is saying by hand, "keep an address here, as Python does".

**What a Python developer should watch for.**

- Do not carry over to ids and units the habit of using aliases to make type hints read well. In Rust real separation is free.
- `raise NotImplementedError` and `todo!()` go in the same place. With both, nobody knows until that line runs.
