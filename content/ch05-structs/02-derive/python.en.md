When an object is passed to a function in Python, the function can **always** change it. Whether it does can be learned only by reading the body.

```python
@dataclass
class Rectangle:
    width: int
    height: int

def double_width(r):
    r.width *= 2            # the caller's object changes

rect = Rectangle(30, 50)
double_width(rect)
print(rect)                 # Rectangle(width=60, height=50)
```

In Rust the same function has to take `&mut Rectangle`, and `&mut rect` shows on the calling line too.

| | Python | Rust |
|---|---|---|
| Does the function change its argument? | read the body to find out | `&mut` in the signature |
| `b = a` | one more name for the same object. Changing `b` changes `a` | a move. An independent copy for a `Copy` type |
| Making a copy | `copy.copy(a)`, `copy.deepcopy(a)` | `a.clone()`. `Clone` must be derived |
| Printing | any object can be passed to `print`. The default looks like `<__main__.Rect object at 0x...>` | a compile error unless `Debug` is derived |
| Output for developers / for users | `__repr__` / `__str__` | `Debug` (`{:?}`) / `Display` (`{}`) |
| `==` | by default compares whether it is the same object. A `@dataclass` compares fields | a compile error without `PartialEq` |

A `@dataclass` generates `__repr__` and `__eq__` in one go. Rust's `derive` makes you pick the same things **one capability at a time**. So the first line of a struct definition tells you what can be done with the type.

In Python, `b.width = 1` after `b = a` makes `a.width` 1 as well, because two names point at one object. In Rust, `let b = a;` on a `Copy` struct is the opposite: two values that do not affect each other.
