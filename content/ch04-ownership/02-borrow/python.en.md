Every Python variable is, in Rust terms, **a shared reference that can be mutated at any time**. The combination Rust forbids is Python's default, which is why code like this runs without an error.

```python
items = [2, 4, 6]
for x in items:
    if x % 2 == 0:
        items.remove(x)   # mutating while iterating
print(items)              # [4]  <- all should be gone, one survives
```

The same code in Rust does not compile: the loop is borrowing `items` while `remove` asks for a `&mut`.

| | Python | Rust |
|---|---|---|
| Can a function change its argument? | always. The signature does not tell you | only through `&mut`, and the call site shows `&mut x` |
| Mutating while iterating | runs and is silently wrong | compile error |
| A reference to an object that is gone | impossible. The refcount keeps it alive | impossible. The compiler rejects it, at no runtime cost |

In Python, "will this function touch my list?" is answered by reading the function body. In Rust, the `&` and `&mut` in the signature are the answer.
