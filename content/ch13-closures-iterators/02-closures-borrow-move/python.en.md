A Python closure always **shares** the variables around it. There is no distinction between borrowing and taking, and the closure and the outer code read and write the same variable at any time.

| | Python | Rust |
|---|---|---|
| Read an outer variable | just works | captured by `&`. The outside can read it too |
| Assign to an outer variable | needs `nonlocal count` | captured by `&mut`. The outside cannot use it while the closure is in use |
| Change an outer list | `items.append(x)`, with no declaration | the same `&mut` capture |
| Keep a value inside the closure | the default argument in `lambda i=i: ...` | `move` |
| Pass it to a thread | everything is shared | `E0373` without `move` |

**Closures made inside a loop.** A common trap in Python.

```python
fs = [lambda: i for i in range(3)]
[f() for f in fs]        # [2, 2, 2]

fs = [lambda i=i: i for i in range(3)]
[f() for f in fs]        # [0, 1, 2]
```

The lambdas share one variable `i`, and by the time they are called `i` is already 2. `i=i` is a trick that stores the value of that moment inside the closure.

In Rust, `move` does that job. Without `move` the code does not compile, so a result like `[2, 2, 2]` cannot happen.

```rust
let fs: Vec<_> = (0..3).map(|i| move || i).collect();   // 0, 1, 2
```

**The mistake in the other direction.** Leave out `nonlocal` in Python, and an assignment in the inner function makes a new local variable while the outer value stays as it was. Its look-alike in Rust is `move` together with a `Copy` value: changing an integer inside a `move` closure changes only the copy the closure holds. In both languages it shows up with no error, as "the counter does not go up".
