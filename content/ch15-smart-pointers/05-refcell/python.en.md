Python needs nothing that corresponds to `RefCell`, because every object can be changed from anywhere. `Rc<RefCell<T>>` is the type closest to an ordinary Python object.

| | Python | Rust |
|---|---|---|
| Changing a shared value | the default | you have to write `Rc<RefCell<T>>` |
| What stops "changing while reading" | hardly anything. Only some data structures check at run time | normally the compiler. With `RefCell`, a check at run time |
| When it is broken | a silently wrong result, or a `RuntimeError` | a panic. It does not pass silently |
| The inside of an unchangeable object | a list inside does change | only a field wrapped in `RefCell` changes |

**What the same mistake looks like in Python.** Changing a list while looping over it gives a wrong result with no error.

```python
items = [1, 2, 3, 4]
seen = []
for item in items:
    seen.append(item)
    if item == 2:
        items.remove(item)
print(seen, items)    # [1, 2, 4] [1, 3, 4]
```

`3` was skipped. There is no warning at all. A dict does check at run time.

```python
d = {"a": 1, "b": 2}
for key in d:
    d[key + "x"] = 0
# RuntimeError: dictionary changed size during iteration
```

This `RuntimeError` is the same kind of check as a `RefCell` panic. It finds out at run time that "it was changed while being read" and stops. Rust normally does this check at compile time, and puts it off to run time only where a `RefCell` is used. Neither way has a path to a silently wrong result like the list case.

**Something that resembles interior mutability.** A Python tuple cannot be changed, but a list inside it can.

```python
t = ([1, 2], 3)
t[0].append(9)
print(t)    # ([1, 2, 9], 3)
```

"Fixed outside, changeable inside" resembles a struct with a `RefCell` field. The difference is that in Rust this is **written in the type.** Seeing `hits: RefCell<u32>` tells you "this field changes even through `&self`", and a field without a `RefCell` can be trusted never to change through a `&`. In Python there is no way to tell from a type which objects change on the inside.

**What a Python developer should watch for.** When `&mut` causes a compile error, wrapping the value in a `RefCell` makes the error go away. But the problem does not go away. The compile error is only moved to a panic at run time. First see whether sorting out the flow of owners and `&mut` solves it, and use `RefCell` for the structures that this does not solve.
