In Python, `b = a` **adds a second name to the same object.** Both names stay usable, and a change made through one is visible through the other.

```python
a = [1, 2]
b = a            # two names, one object
b.append(3)
print(a)         # [1, 2, 3]
```

Code with the same shape in Rust **moves** the name. One object, one owner.

| | Python | Rust |
|---|---|---|
| `b = a` | both share one object | ownership moves and `a` becomes invalid |
| Making a copy | `copy.deepcopy(a)` | `a.clone()` |
| When cleanup happens | when the refcount hits 0; cycles wait for the GC | where the owner's scope ends, always the same place |
| Releasing a resource | `with open(...) as f:` | just leave the scope |

It is close to having Python's `with` block applied to every value by default. The reverse also holds: the Python habit of passing a value to a function and then continuing to use it does not compile in Rust.
