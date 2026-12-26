If you have used pytest, the shape is almost the same. A test is a function, and it passes when it finishes without an exception. In Rust a panic takes the place of the exception.

```python
def test_adds_two_numbers():
    assert add(2, 3) == 5
```

```rust
#[test]
fn adds_two_numbers() {
    assert_eq!(add(2, 3), 5);
}
```

| | Python (pytest) | Rust |
|---|---|---|
| How tests are found | functions whose name starts with `test_` | functions marked `#[test]`. The name does not matter |
| What passing means | it finished without an exception | it finished without a panic |
| Where tests live | usually another file, `test_*.py` | usually the same file, in `#[cfg(test)] mod tests` |
| When a comparison is false | plain `assert a == b` is enough; pytest shows both values | use `assert_eq!` to see both values. `assert!(a == b)` shows only the condition |
| To compare and print | every object has `==` and `repr` | the type needs `PartialEq` and `Debug`, or it does not compile |
| Integer subtraction below zero | `200 - 300` is `-100` | on a `u32` a debug build panics. Tests run as a debug build |
| Comparing floats | `0.1 + 0.2 == 0.3` is `False`. Use `pytest.approx` or `math.isclose` | `false` as well. Compare the absolute difference yourself |

The biggest difference is pytest's `assert` rewriting. pytest reads `assert a == b` and rewrites it so that a failure shows the values of `a` and `b`. Rust's `assert!` does nothing of the kind. So for equality, write `assert_eq!` from the start.

`unittest`'s `assertEqual(first, second)` is like Rust here too: neither argument is designated as the expected one.

"A test with no `assert` passes" is just as true in Python. A `test_` function that calls something and only prints always passes under pytest too.
