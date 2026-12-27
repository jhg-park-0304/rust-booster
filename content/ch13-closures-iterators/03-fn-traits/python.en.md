Python has no such distinction. Everything callable is one kind of thing, and how many times it may be called is not written in a type.

| | Python | Rust |
|---|---|---|
| The type of a callback | one, `Callable[[int], int]` | one of `Fn`, `FnMut`, `FnOnce` |
| A callback to be called only once | said in the documentation. A second call fails at run time | `FnOnce`. A second call does not compile |
| A callback that changes state | no distinction | `FnMut`. It cannot be passed where the receiver requires `Fn` |
| A sort key | `items.sort(key=lambda r: r.width)` | `items.sort_by_key(\|r\| r.width)` |

**"Only once" becomes part of the type.** Things to be used only once are common in Python: an iterator that is empty after one read, a connection that must not be closed twice, a callback that must hand over its result once. Keeping to that is up to whoever calls.

```python
def run(make):
    first = make()
    second = make()   # if make hands over a resource, this is where it goes wrong
```

In Rust, the moment a closure hands a value out, it is `FnOnce` only, and a second call is a compile error. In the other direction, a function that says it takes `impl FnOnce()` leaves the promise "called at most once" in its signature.

**The direction of reading.** In Python, to know how often and when a function calls its callback, you read the implementation. In Rust you look at the bound first. `FnOnce` means at most once. `FnMut` means it may be called many times and state may carry over between calls. `Fn` means many calls leave the closure's state unchanged.
