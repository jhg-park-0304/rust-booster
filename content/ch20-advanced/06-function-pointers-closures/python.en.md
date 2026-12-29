In Python functions, methods, classes and lambdas are all one thing, "an object you can call". In Rust the types part ways depending on **what is captured**.

| | Python | Rust |
|---|---|---|
| Taking a function as an argument | `Callable[[int], int]` | `impl Fn(i32) -> i32` |
| Passing only a name | `map(str, items)` | `.map(ToString::to_string)` |
| A constructor as a function | `map(Point, xs)` | `.map(Meters)`, `.map(Status::Value)` |
| Dispatch table | `{"add": add, "neg": lambda n: -n}` | `match`, or `HashMap<&str, fn(i32) -> i32>` |
| A function in a field | `button.on_click(x)` | `(button.on_click)(x)` |
| Returning a function | Just return it | `impl Fn` or `Box<dyn Fn>` |

**Mixing functions with state into the table.**

```python
offset = 100
ops = {
    "abs": abs,
    "shift": lambda n: n + offset,
}
```

A Python lambda is the same kind of object whether or not it uses an outer variable. In Rust `"shift"` captures `offset`, so it does not fit in a `fn(i32) -> i32`. The whole table has to be made of `Box<dyn Fn(i32) -> i32>`.

**The time of capture differs.** A Python lambda reads the variable **when it is called**.

```python
fs = [lambda n: n + i for i in range(3)]
[f(0) for f in fs]      # [2, 2, 2]
```

Rust's `(0..3).map(|i| move |n| n + i)` holds the `i` from when it was made, giving 0, 1, 2. The famous trap is not there.

**What a Python developer should watch for.**

- If `obj.callback(x)` gives `E0599`, it is a function in a field. Add parentheses. Python looks up the attribute first and then calls it, so it does not tell the two apart.
- Returning a different lambda from each side of an `if` is common in Python. In Rust it is a `Box<dyn Fn>`, or in many cases an `enum` is the better answer.
- The habit of passing a name, as in `map(str.upper, items)`, carries over, but it does not fit when there is one more layer of reference. Write a closure then.
