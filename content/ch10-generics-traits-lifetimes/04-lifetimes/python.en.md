Python has no lifetimes, because it has no need for them. In Python a reference keeps its value alive. While any name points at an object the object does not go away, so a reference to a value that is gone cannot come about.

| | Python | Rust |
|---|---|---|
| When a value goes away | when nothing points at it any more | when the owner's scope ends |
| Can a reference outlive its value? | no. The reference keeps the value alive | no. It does not compile |
| What guarantees that | reference counts and the GC, while running | a check at compile time |
| A function returns one of its arguments | nothing in the signature marks it | `'a` says which argument it came from |
| Run-time cost | a count kept and managed for every object | none |

In Rust a reference does not keep its value alive. The value goes away when its owner says so, and a reference may be used only before that. The notation that carries that "before" across a function is the lifetime.

Python's lack of this information has a consequence.

```python
def longest(x, y):
    return x if len(x) > len(y) else y

a = [1, 2, 3]
b = [4]
w = longest(a, b)
a.append(9)
print(w)        # [1, 2, 3, 9]
```

`w` is the same list as `a`. Whether `longest` builds a new list or hands back one of its arguments is not in the signature; it takes reading the body. Changing `a` changed `w` too.

Rust's `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str` has "the result borrows `x` or `y`" written in the signature. So code that changes `a` or `b` while `w` is in use does not compile. A function that builds and returns a new value says `-> String`, and its result has nothing to do with the originals.

Reading lifetimes uses a question you already ask in Python: "is what this function returned the same thing I passed in, or something newly made?" In Rust the answer is in the signature.
