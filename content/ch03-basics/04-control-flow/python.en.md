Python lets almost any value stand in a condition. An empty list, `0`, `""` and `None` are false and everything else is true. Rust has no such rule.

```python
if items:              # if it is not empty
    ...
while n:               # until it reaches 0
    n -= 1
label = "pass" if score >= 60 else "fail"
```

| | Python | Rust |
|---|---|---|
| In a condition | any value (truthiness) | a `bool` only |
| "if it is not empty" | `if items:` | `if !items.is_empty()` |
| "if it is not zero" | `if n:` | `if n != 0` |
| Conditional expression | `a if c else b` | `if c { a } else { b }` |
| Infinite loop | `while True:` | `loop { }` |
| `range(1, 4)` | 1, 2, 3 | `1..4` |
| Including the end | `range(1, 5)` | `1..=4` |
| Backwards | `reversed(range(3))` | `(0..3).rev()` |
| Result of a loop | keep it in a variable, then `break` | return it with `break value` |

`range` and `..` agree even on excluding the end, so they port easily. The thing to watch is truthiness. In Python `if count:` and `if count > 0:` behave differently when `count` is negative, and the code alone does not say which one the author meant. Rust always makes you spell it out, so the reader never has to guess.

Python's `for ... else` does not exist in Rust.
