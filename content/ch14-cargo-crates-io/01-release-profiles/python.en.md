Python has no compile step, so the idea of a profile is unfamiliar, but there is one switch that does the same job.

| | Python | Rust |
|---|---|---|
| Development run | `python app.py` | `cargo run` (dev profile) |
| Optimized run | `python -O app.py` | `cargo run --release` |
| Checks that disappear then | `assert` statements | `debug_assert!`, the integer overflow check |
| Telling which one you are in | `__debug__` | `cfg!(debug_assertions)` |
| Where the settings live | flags and environment variables at run time | `[profile.*]` in `Cargo.toml` |

**`python -O` removes `assert` statements.** That is why Python, too, says "do not validate input with `assert`": run with `-O`, the validation is gone. Rust's `debug_assert!` sits in exactly that spot. The difference is the name. Rust's `assert!` stays in release, and the one that disappears carries `debug_` in its name, so you can tell them apart from the code alone.

**The default is the other way round.** Most Python programs ship without `-O`, so the behavior you saw while developing is the behavior in production. In Rust the binary you ship is normally built with release. You have to keep in mind, far more often than in Python, that what you saw during development and what the user gets are different builds.

**Integer overflow is a problem Python does not have.** A Python `int` grows as large as it needs to.

```python
>>> 200 + 100
300
>>> 2**64 + 1
18446744073709551617
```

Rust's `u8`, `i32` and `u64` have a fixed size, and what happens when one overflows depends on the profile. The place where Python gives a similar experience is NumPy.

```python
>>> np.array([200], dtype=np.uint8) + np.array([100], dtype=np.uint8)
array([44], dtype=uint8)
```

The wrapped value comes out with no warning. That is what `+` does in a Rust release build. The question you ask when choosing a dtype for a NumPy array, "does this value fit in this size?", is one you ask in Rust for every integer type.
