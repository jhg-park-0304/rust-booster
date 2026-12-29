Python uses its syntax for taking a value apart into names (unpacking) in the same places. The shapes are nearly the same. What differs is when you find out that a shape is wrong.

| Place | Python | Rust |
|---|---|---|
| Assignment | `low, high = stats(scores)` | `let (low, high) = stats(&scores);` |
| A different count | `ValueError` at run time | compile error `E0308` |
| `for` | `for i, (name, score) in enumerate(scores):` | `for (i, (name, score)) in scores.iter().enumerate()` |
| Only when there is a value | `if (m := find(x)) is not None:` | `if let Some(m) = find(x)` |
| Loop while there is one | `while stack:` then `top = stack.pop()` on the next line | `while let Some(top) = stack.pop()` |
| Parameters | cannot unpack. `x, y = point` in the body | `fn f(&(x, y): &(i32, i32))` |

**Unpacking with the wrong count shows up only when it runs.**

```python
low, high = stats([70, 95, 82])
# ValueError: too many values to unpack (expected 2)
```

When the function is changed to return three values, Python raises on the day that line runs. Leaving out the parentheses, as in `for rank, name, score in enumerate(...)`, is found the same way when the first item is taken: `ValueError: not enough values to unpack (expected 3, got 2)`. In Rust both are `E0308` and no program is built, because the length of a tuple is part of its type.

**A name bound with `:=` is visible outside the `if`.**

```python
if (number := int(text)) > 40:
    ...
print(number)        # usable here too
```

In Rust's `if let Ok(number) = text.parse::<i32>()`, `number` is visible only inside those braces. Using it outside is `E0425`. To use it outside, write the `let ... else` of the next lesson.

**`while stack:` takes two lines for "is it non-empty" and "take one".**

```python
while stack:
    top = stack.pop()
```

Rust's `while let Some(top) = stack.pop()` does both on one line. `pop()` returns an `Option`, and the pattern checks "there is a value" as it takes it out. There is no room for getting the order wrong and popping from an empty list.

**What a Python developer should watch for.**

- Python 3 has no syntax for unpacking a tuple in a parameter (Python 2 had it and it was removed). In Rust the parameters of functions and closures are patterns, so shapes like `|(name, qty)|` and `|&(x, y)|` are common in iterator code. The number of parentheses and `&` has to agree with the type of the value.
- Python's `for x in items:` does not consume `items`. Rust's `for x in items` moves the `Vec`, and `for x in &items` borrows it. The type of the names the pattern binds follows: values or references.
- The `match` of Python 3.10 uses patterns too, but only inside a `match` statement. Rust uses one pattern syntax for `let`, `for` and parameters as well.
