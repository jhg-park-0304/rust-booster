The type that corresponds to `dict` is `HashMap`. The syntax differs, and the mapping between them is simple.

| Task | Python `dict` | Rust `HashMap` |
|---|---|---|
| Insert | `d[k] = v` | `map.insert(k, v)` |
| Look up, failing if missing | `d[k]` raises `KeyError` | `map[&k]` panics |
| Look up, missing is fine | `d.get(k)` is `None` | `map.get(&k)` is `None` |
| Look up with a default | `d.get(k, 0)` | `map.get(&k).copied().unwrap_or(0)` |
| Insert only if missing | `d.setdefault(k, v)` | `map.entry(k).or_insert(v)` |
| Count | `d[k] = d.get(k, 0) + 1` | `*map.entry(k).or_insert(0) += 1` |
| Order of a loop | **insertion order** (guaranteed since 3.7) | not defined |

The one to be most careful with is order. In Python `for k in d:` runs in insertion order, and a lot of code leans on that. Carry the same code over to Rust and it compiles and runs, with output whose order changes from run to run.

`d[k] += 1` does not carry over as it is either.

```python
counts = {}
counts["red"] += 1      # KeyError: 'red'
```

In Python that is a `KeyError` at run time. In Rust `counts["red"] += 1` does not compile at all, and rustc says to use `entry`.

The thing closest to `collections.defaultdict` is `entry`. A `defaultdict`, though, creates a key **on a mere read**, while in Rust a key appears only on a line that says `entry(k).or_insert(v)`. `get` creates nothing.

The conditions on keys are similar too. Python accepts only hashable values as keys, so a `list` cannot be one. Rust requires `Eq` and `Hash`. The difference is in types you define yourself.

```python
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

d = {Point(1, 2): "home"}
print(d.get(Point(1, 2)))       # None
```

A Python class hashes by **whether it is the same object** by default, so looking up a newly made `Point` with the same contents finds nothing, with no error. In Rust a struct with no derive does not compile as a key, and with `#[derive(PartialEq, Eq, Hash)]` it compares by the values of its fields.

Ownership is the part Python does not have. `map.insert(name, 10)` moves `name` into the map, so `name` cannot be used afterwards.
