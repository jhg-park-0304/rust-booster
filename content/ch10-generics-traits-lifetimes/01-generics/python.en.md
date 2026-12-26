A Python function takes "any type" from the start. `def largest(xs)` works on a list of numbers and on a list of strings, with nothing extra to do. That a type does not fit is found out when the line runs.

```python
def largest(xs):
    best = xs[0]
    for x in xs:
        if x > best:
            best = x
    return best

largest([1, "a"])   # TypeError: '>' not supported between instances of 'str' and 'int'
```

| | Python | Rust |
|---|---|---|
| A function for several types | just write it | declare a type blank with `<T>` |
| The body uses `>` | allowed. Whether the object supports it is checked when it runs | allowed only when the signature says `T` can be compared |
| Called with a type that does not fit | `TypeError` on that line, at run time | does not compile |
| When it is checked | on every call, on reaching the line | the body once for every `T`, each call at the call |
| `list[T]`, `TypeVar` | hints. They do not affect running; only tools such as mypy read them | the type itself. If it does not fit, no executable is produced |
| Types inside one list | can be mixed, as in `[1, "a", 2.5]` | every element of a `Vec<T>` is the same `T` |

Python's way is called duck typing. The function does not ask "does this object support `>`?"; it just tries. A generic Rust function is the opposite: every operation the body uses has to be written in the signature beforehand. Reading the signature alone tells you what the function demands of `T`, and also that the body does nothing that is not written there.

If you have used `typing.TypeVar`, the shape is familiar.

```python
T = TypeVar("T")
def first(xs: list[T]) -> T: ...
```

```rust
fn first<T>(xs: &[T]) -> &T
```

They read the same way and differ in force. In Python, passing a value that disagrees with the hint still runs.
