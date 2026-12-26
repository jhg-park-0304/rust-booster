Python has `Enum` and `match` too. They look similar, but **nobody checks for a case you left out.**

```python
from enum import Enum

class Light(Enum):
    RED = 1
    YELLOW = 2
    GREEN = 3

def seconds(light):
    match light:
        case Light.RED:
            return 30
        case Light.GREEN:
            return 45

print(seconds(Light.YELLOW))    # None. No error
```

The same code does not compile in Rust.

| | Python | Rust |
|---|---|---|
| A case left out | with no fitting `case` it just falls through. The function returns `None` | compile error, naming the missing variant |
| Adding a variant | existing `match` statements run as before | every place that matches on the enum is a compile error |
| Data carried by a variant | an `Enum` value is a fixed constant. It cannot hold different data per value | each variant carries its own, as in `Circle(u32)` and `Rect { width, height }` |
| One of several kinds | several classes and `isinstance`, or a `"type"` key in a `dict` | one enum |
| Taking data out | `obj.radius` at any time. `AttributeError` at run time if absent | only inside that variant's arm |

To express "a shape is a circle or a rectangle" in Python, one usually writes several classes and splits on `isinstance`. When a class is added, finding and fixing every place that splits on `isinstance` is a person's job. A type checker with `assert_never` catches some of it, with no effect on execution.

In Rust this is the language's default behaviour. That is why Rust code so often expresses state as an enum where other code would use a `bool` or a string, and why a review checks whether a `match` writes out every case.
