Nearly the same as Python's iterator protocol. `__next__` is `next`, and only the way the end is signalled differs.

| | Python | Rust |
|---|---|---|
| The next item | `next(it)` | `it.next()` |
| The end | a `StopIteration` exception | `None` |
| An iterator from a collection | `iter(v)` | `v.iter()`, `v.iter_mut()`, `v.into_iter()` |
| An item | the object itself | your choice of `&T`, `&mut T`, `T` |
| `v` after `for x in v` | still usable | moved, not usable. Write `for x in &v` |
| Using a finished iterator again | an empty result, with no error | does not compile |

**A finished iterator.** A common bug in Python.

```python
it = iter([1, 2, 3])
total = sum(it)      # 6
count = len(list(it))   # 0. it has already reached the end
```

No error, only a wrong value. `map`, `filter`, `zip`, generators and file objects all behave this way.

In Rust, `sum` takes the iterator by value, so a line that uses `it` afterwards is stopped with `E0382`. The property "can be gone through only once" is expressed through ownership.

**After calling `next` yourself.** Here the two languages agree. A `for x in it` after one `next(it)` starts from the second item. In Rust too, a `for` or a `sum` after `it.next()` sees only what is left. The compiler does not stop this, because it may be what was meant.

**Choosing the item type.** In Python's `for x in items`, `x` is always that very object in the list. `x.total += 1` changes the original, and `x = 0` changes nothing. In Rust, whether you read (`iter`), change (`iter_mut`) or take (`into_iter`) is decided when the iterator is made.
