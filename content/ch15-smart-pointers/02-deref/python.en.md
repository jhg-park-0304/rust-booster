Python has no operation that follows an address with `*`. A variable is always an address, and writing its name always gives the object at that address. There is no way to tell "the address itself" from "the value at the address", and no need to.

| | Python | Rust |
|---|---|---|
| Following an address | always automatic. There is no syntax | `*y`. Automatic in method calls and arguments |
| Comparing an address with a value | does not happen. `y == 5` compares values | `E0277`. `&i32` and `i32` are different types |
| Using a wrapper like the value inside | forward with `__getattr__` | implement `Deref` |
| The type a function takes | not checked | checked. Deref coercion makes it fit |

**The closest thing to `Deref` is delegation through `__getattr__`.**

```python
class Wrapper:
    def __init__(self, inner):
        self._inner = inner

    def __getattr__(self, name):
        return getattr(self._inner, name)

Wrapper("hello").upper()     # 'HELLO'
```

When `Wrapper` has no `upper`, it is looked up on the object inside. This is the behaviour of Rust's `m.len()`, which follows `deref` to find `len` on `String` when `MyBox` has none.

The difference is **when it is decided.**

| | Python's `__getattr__` | Rust's `Deref` |
|---|---|---|
| When the lookup happens | at run time, on every call | once, at compile time |
| Calling a name that is not there | `AttributeError` at run time | a compile error |
| Cost | a lookup per call | none. Only the direct call remains in the compiled code |

**Deref coercion is a device Python does not need.** A Python function does not check the types of its arguments, so any object that behaves like a `str` passes. A Rust function declares that it takes only `&str`, and the compiler holds everyone to that. Deref coercion is the exception on top of that strictness which lets `&String` and `&Box<String>` stand where `&str` is expected. It goes only in the one direction `Deref` sets, and every other type mismatch is still an error.

One caution is common to both languages. A wrapper that forwards everything through `__getattr__` exposes every method of the wrapped object. If the point of wrapping was to allow only some of them, the point is lost. Implementing `Deref` on a Rust type that is not a smart pointer is the same problem.
