Operators are methods in both languages: `__add__` in Python, `Add::add` in Rust. The difference is **when it is decided which implementation to call**.

| | Python | Rust |
|---|---|---|
| `a + b` | `a.__add__(b)`, and if that fails `b.__radd__(a)` | `Add::add(a, b)`. Only the left is looked at |
| Telling right-hand types apart | `isinstance` inside the method | Separate `impl Add<Meters>` and `impl Add<Millimeters>` |
| Unsupported combination | `TypeError` while running | Compile error |
| `a += b` | Falls back to `__add__` when there is no `__iadd__` | `E0368` when there is no `AddAssign` |
| `a` after the operation | Still usable | Moved, unless it is `Copy` |

**Telling right-hand types apart.** Python does it inside one method.

```python
def __add__(self, other):
    if isinstance(other, Millimeters):
        return Millimeters(self.value + other.value)
    if isinstance(other, Meters):
        return Millimeters(self.value + other.value * 1000)
    return NotImplemented
```

Rust does it with two `impl`s. Which one is called is settled at compile time, and a missing combination shows before anything runs.

**Python designed dates the same way.**

```python
date - date        # timedelta
date + timedelta   # date
date + date        # TypeError: unsupported operand type(s) for +: 'datetime.date' and 'datetime.date'
```

A combination without a meaning is left out on purpose in both. In Rust the gap is a compile error.

**Rust does not have the `+=` trap.** In Python, `a += [2]` shows through another name for the same list, and `a = a + [2]` does not. In Rust `+=` takes `&mut self`, so while the value is being changed nobody can look at it under another name.

**The closest thing to an associated type** is `Iterator[int]` from `typing`. In Python, though, it is only an annotation, and a class that claims to be two kinds of `Iterator` still runs. In Rust, "this type has one `Item`" is kept by `E0119`.

**What a Python developer should watch for.**

- There is no automatic fallback like `__radd__`. For `b + a` to work as well, write `impl Add<A> for B` separately.
- If `total += price` gives `E0368`, what is missing is `AddAssign`, not `Add`. Rust does not fall back to `+` as Python does.
- The habit of using `a` after `a + b` is stopped by `E0382`. Implement it so that `&a + &b` works, or check that `a` is really not needed any more.
