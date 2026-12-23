The closest thing to a struct in Python is a `@dataclass`. The biggest difference is that **the list of fields is fixed and the compiler checks it**.

```python
from dataclasses import dataclass

@dataclass
class User:
    name: str
    active: bool

user = User("ferris", True)
user.actve = False      # a typo. A new attribute appears, with no error
print(user.active)      # True
```

In Rust, `user.actve = false;` is a compile error saying there is no such field.

| | Python | Rust |
|---|---|---|
| List of fields | can grow at run time | only what the definition has. A typo is a compile error |
| Creating with a field left out | `TypeError` when that line runs | compile error |
| Default values | `active: bool = True` | cannot be written in the definition |
| A copy with some changes | `dataclasses.replace(u, name="crab")`. The original is untouched | `User { name, ..u }`. The original's `String` fields are moved |
| Forbidding change | `@dataclass(frozen=True)`, per class | `let` and `let mut`, per binding |
| A type that separates units | `NewType("Meters", float)`. Only the type checker looks | `struct Meters(f64);`. Mixing them is a compile error |

An attribute of a Python object is a reference to another object, so two objects can point at the same list. A field of a Rust struct **owns** its value, so two structs cannot hold the same `String`. That is why `..base` is a move and not a copy.

With `Meters` and `Seconds` made by `NewType`, a Python program runs as usual when they are passed in the wrong order. Unless a type checker is run, nothing tells you. In Rust, compiling is that check.
