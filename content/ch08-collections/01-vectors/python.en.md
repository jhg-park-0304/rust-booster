The type closest to Python's `list` is `Vec`. Most of the differences run one way: things that happened quietly at run time become compile errors.

| | Python `list` | Rust `Vec<T>` |
|---|---|---|
| Element types | any values, mixed | one type; use an enum to mix |
| Index out of range | `IndexError` exception | panic; `v.get(i)` gives `None` |
| Negative index | `lst[-1]` is the last element | none; use `v.last()` or `v[v.len() - 1]` |
| Slice out of range | `lst[5:10]` is quietly `[]` | `&v[5..10]` panics |
| `x = lst[0]` | two names for the same object | a copy if `Copy`, otherwise a compile error |
| Changing it while looping | allowed, with results that are hard to predict | compile error |

Changing a list while looping over it is the classic case.

```python
v = [1, 2, 2, 3]
for n in v:
    if n == 2:
        v.remove(n)
print(v)        # [1, 2, 3]: one 2 is left
```

Removing an element shifts the later ones down by one, while the loop moves on to the next index and skips the element that slid into place. There is no error. In Rust, code that calls `v.remove(...)` inside `for n in &v` does not compile.

Changing elements is written differently too.

```python
prices = [100, 200, 300]
for p in prices:
    p += 50
print(prices)   # [100, 200, 300]: unchanged
```

In Python `p += 50` only rebinds the name `p` to a new number. In Rust you write `for p in &mut prices { *p += 50; }`, which says in the code that the slot inside the list is being changed.
