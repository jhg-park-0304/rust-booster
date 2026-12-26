In Python, `import` finds the file. In Rust that job belongs to `mod`, and it is done once.

```python
# with greet.py next to main.py, this is all it takes
import greet
print(greet.hello("Ferris"))
```

A Rust crate laid out the same way does not compile unless `main.rs` says `mod greet;`.

| | Python | Rust |
|---|---|---|
| When a file joins the program | The moment someone imports it. It is looked up while running | When the parent module has a `mod` declaration. Decided at compile time |
| How often it is written | `import` in every file that uses it | `mod` once in the whole crate, `use` in every file that uses it |
| A directory's own code | `shapes/__init__.py` | `shapes/mod.rs`, or `shapes.rs` beside it |
| Errors in a file nobody uses | Hidden until it is imported | Hidden if it is not declared. Once declared it is compiled even if nobody uses it |
| Importing each other | `a` and `b` doing `from ... import` on each other can raise `ImportError` | Modules of one crate refer to each other freely |

The difference in the last row comes from how each works. Python's `import` **runs** the file, so order matters. Rust first gathers the whole crate by following `mod` declarations and then compiles it in one go, so there is no order.

The most common mistake carried over from Python is using `mod` like `import`. Write `mod config;` in every file that uses `config`, and each time Rust tries to create a new **child** module of that file and fails to find its file. The using side writes `use crate::config;`.
