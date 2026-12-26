Python has one way to report failure: the exception. A missing file, bad input and a bug in the code are all raised, and all caught with `try`/`except`. Rust splits this in two.

| Kind of failure | Python | Rust |
|---|---|---|
| A bug in the code, which must not happen | exception | panic |
| A failure that can happen | exception | `Result` (next lesson) |

So only some Python exceptions correspond to a panic.

| Python | Rust |
|---|---|
| `v[99]` raises `IndexError` | `v[99]` panics |
| `d["x"]` raises `KeyError` | `map["x"]` panics |
| `1 // 0` raises `ZeroDivisionError` | `1 / 0` panics |
| `assert x > 0` | `assert!(x > 0)` |
| `raise NotImplementedError` | `todo!()` |

The biggest difference is that a panic **is not caught**.

```python
try:
    value = items[index]
except IndexError:
    value = None
```

This shape is common in Python: try it first and catch the failure. In Rust nobody writes code that catches a panic and carries on. Where something can fail, the side that does not panic is chosen from the start.

```rust
let value = items.get(index);   // Option
```

Numbers differ as well.

| Expression | Python | Rust |
|---|---|---|
| `1.0 / 0.0` | `ZeroDivisionError` | `inf` |
| `-7 // 2` and `-7 / 2` | `-4` | `-3` |
| product of large integers | grows more digits | overflow: panics in debug, wraps in release |

`assert` differs too. Python removes `assert` when run with `-O`. Rust's `assert!` stays in a release build. What a release build drops is `debug_assert!`.
