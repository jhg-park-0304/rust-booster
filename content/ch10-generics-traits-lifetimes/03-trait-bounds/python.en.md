A Python function puts no condition on its arguments. `def notify(item): print(item.summarize())` takes any object that has `summarize`, and when one without it comes in, that line raises `AttributeError`. Writing the type hint `item: Summary` does not affect how it runs.

| | Python | Rust |
|---|---|---|
| Where the condition is written | nowhere. In a hint or a docstring | in the bound of the signature |
| Passing a value that does not meet it | an error the moment the body calls the method | a compile error on the calling line |
| The body does something not in the condition | fine if the object happens to support it | a compile error in the body |
| Checking the type at run time | `isinstance(x, Summary)` | not needed. It is over at compile time |

`typing.Protocol` is the closest thing to a bound. It names the condition "a type with these methods", and mypy checks the callers. It differs from Rust in two ways: the check can be skipped and the program run anyway, and a class passes on matching method names alone, without declaring that it implements the `Protocol`. In Rust, a `Post` with a method of the right name is still not a `Summary` unless there is an `impl Summary for Post`.

**The type returned** is where the two differ most.

```python
def latest(breaking):
    if breaking:
        return Article("Rust 2.0")
    return Post("nothing new")
```

This is ordinary Python. Rust's `-> impl Summary` cannot be written like this. One function returns one type, because the size of the value the caller receives and the method that will be called are settled at compile time. To return a different type on each branch, wrap them in an enum or use `Box<dyn Summary>`, covered in chapter 18.

Comparison differs too. Python's `max` and a `largest` written with `>` in Rust behave identically on `NaN`.

| | Python `max(...)` | Rust `largest(...)` |
|---|---|---|
| `[1.0, nan, 3.0]` | `3.0` | `3` |
| `[nan, 1.0, 3.0]` | `nan` | `NaN` |

In both languages a comparison with `NaN` is always false. The difference is in the types. Rust separates "a type whose values can always be ordered", `Ord`, from "a type that may have pairs with no order", `PartialOrd`. `f64` implements `PartialOrd` only. So `sort()` cannot be called on a `Vec<f64>`, and that fact is the signal to decide what to do about `NaN`.
