In Python `x = 5` both declares and assigns, and anything may be put under the same name again. Rust splits that one action into three.

```python
x = 5
x = 6            # assign again
x = "six"        # a different type is fine
```

| What you want | Python | Rust |
|---|---|---|
| Create a variable | `x = 5` | `let x = 5;` |
| Change the value of the same variable | `x = 6` | `x = 6;`, only if declared with `let mut x` |
| Put another type under the same name | `x = "six"` | `let x = "six";` (shadowing, a new variable) |
| A constant | `MAX = 3` (a convention; it can be changed) | `const MAX: u32 = 3;` (changing it is a compile error) |

Python has no declaration keyword, so **a misspelt name quietly creates a new variable**. Write `totl += 1` after `total = 0` and you meet the `NameError` only at run time. In Rust, assigning to a name never seen before, without `let`, does not compile.

The closest match to Python's reassignment is `mut`, not shadowing, because shadowing ends with its scope. `let total = total + n;` inside a loop does not change the outer `total`, unlike Python's `total = total + n`.
