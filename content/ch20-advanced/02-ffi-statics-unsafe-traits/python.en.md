`ctypes`, which calls C functions from Python, has a place to write signatures as well. In both languages **nobody checks** that the signature is right. The difference is what happens when you leave it out.

| | Python `ctypes` | Rust |
|---|---|---|
| Writing the signature | `argtypes`, `restype`. Optional | `extern` block. Required |
| Return type left out | Assumed to be `int` | Does not compile |
| Strings | `b"rust"`. The 0 byte at the end is added for you | `c"rust"` or a `CString` |
| A mark where it is called | None | `unsafe { }` |
| Changing a global | `global hits` | `static` with an atomic or a `Mutex` |

```python
import ctypes
libc = ctypes.CDLL(None)
libc.strlen.argtypes = [ctypes.c_char_p]
libc.strlen.restype = ctypes.c_size_t
print(libc.strlen(b"rust"))       # 4
print(libc.strlen(b"a\0b.txt"))   # 1. C takes the 0 byte as the end
```

The last line is not an error. Rust's `CString::new("a\0b.txt")` returns an `Err` for the same input.

**A global counter.** This is a common shape in Python.

```python
hits = 0

def record_hit():
    global hits
    hits += 1
```

When several threads call it, counts can go missing in Python too, because another thread can take over between the read, the add and the write. But in Python the number is merely wrong, while with Rust's `static mut` it is UB, where the whole program loses its meaning. That is why Rust asks for `unsafe` on this shape. In both languages the answer is a lock or an atomic.

**`const` is an idea Python does not have.** Write `START = Counter()` in Python and the module holds one object that everybody shares. That is Rust's `static`. Rust's `const START` is not an object but a name for an expression, and every use gives a new value. Carry over the Python habit "a name in capitals is a constant" to `const COUNTER: AtomicU32` and you get a counter that always starts from 0.

**What a Python developer should watch for.**

- Do not keep `CString::new(name)?.as_ptr()` in a variable. In Python the reference count keeps the original alive, but a raw pointer in Rust keeps nothing alive.
- `unsafe impl Send` is not a `# type: ignore` that calms the type checker. A wrong `# type: ignore` leaves the run as it was, while a wrong `unsafe impl Send` creates a data race.
