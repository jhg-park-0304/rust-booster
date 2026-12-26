When a Python object points at another object, that object stays alive for as long as it is pointed at. So there is never a need to tell "an object holding something borrowed" from "an object holding something owned".

```python
class Excerpt:
    def __init__(self, part):
        self.part = part
```

Wherever `part` came from, the `Excerpt` can hold it for as long as it likes. Rust's `struct Excerpt<'a> { part: &'a str }` must not see its original go away first, and that condition is written into the type as `<'a>`.

Python has one more way of staying clear of the problem: **copying.**

| Code | Python | Rust |
|---|---|---|
| The first 5 characters of a string | `text[:5]` builds a new `str` | `&text[..5]` points into the original. No copy |
| Part of a list | `xs[1:3]` builds a new list | `&xs[1..3]` points into the original |
| How the result relates to the original | it does not. Each lives on its own | the result cannot outlive the original |

A Python slice is a copy, so it is not entangled with its original. A Rust slice is a borrow, which is fast, and lifetimes come with it. Copy in Rust too, with `text[..5].to_string()`, and the situation is Python's: the lifetime is gone.

Python's tool for looking at a part without copying is `memoryview`. There, Rust's rule shows up **at run time.**

```python
b = bytearray(b"hello world")
v = memoryview(b)[0:5]
b.extend(b"!")     # BufferError: Existing exports of data: object cannot be re-sized
```

While the view is alive the original cannot be resized. The reason is that of chapter 8's "holding a reference and calling `push`". Python raises an exception when the line runs; Rust does not compile it.

String literals differ too. In Python every string is the same kind of object. In Rust a literal is a `&'static str`, and a string made while running is a `String` with an owner. When a function asks for a `&'static str`, a string made while running cannot be passed.
