A Python function that ends without meeting a `return` quietly returns `None`. Rust catches the same mistake at compile time.

```python
def sign(n):
    if n < 0:
        return -1
    if n > 0:
        return 1
    # n == 0 arrives here and returns None

print(sign(0) + 1)     # a TypeError at run time
```

| | Python | Rust |
|---|---|---|
| Parameter types | optional (type hints) | mandatory |
| Return type | optional | mandatory if it returns a value |
| A path that misses `return` | returns `None`. Shows up at run time | a compile error |
| Returning the last value | `return x` | `x` (no semicolon) |
| No value | `None` | `()` |
| Defaults and keyword arguments | `def f(a, b=1)`, `f(b=2)` | do not exist |

Python's type hints do not affect execution, while a Rust signature is checked by the compiler at every call. So in Rust **the signature is the contract**.

Python has nothing that corresponds to "a semicolon throws the value away". Reading Rust takes the habit of checking the last line of a function separately.
