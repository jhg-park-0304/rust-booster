`use` looks like Python's `from ... import ...`, but it finds no files, and it treats name clashes differently.

| Python | Rust | Difference |
|---|---|---|
| `from shapes.circle import area` | `use shapes::circle::area;` | Rust's `use` reads no file; a `mod` must already exist |
| `from shapes import circle` | `use shapes::circle;` | |
| `from shapes.circle import area as circle_area` | `use shapes::circle::area as circle_area;` | |
| `from shapes.circle import *` | `use shapes::circle::*;` | Rust brings in `pub` names only |
| `from .core import Thing` in `__init__.py` | `pub use core::Thing;` in `lib.rs` | Rust needs `pub` for the name to show outside |

```python
from circle import area
from square import area     # silently replaces the first area
```

The same code is a compile error (E0252) in Rust. One module cannot create the same name twice.

The second difference is **whether an imported name goes out again**. In Python, once `main.py` does `from fmt import money`, another file can use that name as `main.money`: an imported name becomes a public name of the module. In Rust a name created by `use` is private. Sending it out takes a separate `pub use`.

So in Rust "the names this module exports" can be counted by looking for `pub`. In Python that is hard to know unless `__all__` is written down.
