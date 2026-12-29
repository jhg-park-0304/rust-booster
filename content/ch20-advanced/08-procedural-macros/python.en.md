They look like decorators. When they run and what they are given are different.

| | Python | Rust |
|---|---|---|
| `@logged` / `#[logged]` | Takes the finished **function object** and returns another object | Takes the **code** of the function and returns other code |
| `@dataclass` / `#[derive(...)]` | Looks at the class on import and attaches methods | Reads the code of the struct while compiling and makes an `impl` |
| When | While the program runs | While building. Only the result is in the executable |
| If it is wrong | An exception on import or on a call | A compile error |

**The closest thing is `@dataclass`.** It reads the fields, builds the code of `__init__`, `__repr__` and `__eq__` as strings, and `exec`s it. A derive macro does the same job, but rustc checks the generated code exactly as it checks code written by hand.

**`return` in a wrapper behaves differently.** A Python decorator **calls** the original function.

```python
def logged(f):
    def wrapper(*args):
        print("enter", f.__name__)
        result = f(*args)          # a return inside f comes back to here
        print("leave", f.__name__)
        return result
    return wrapper
```

So `leave` is printed even if `f` returns early. If an attribute macro **moved the body in**, that `return` leaves the outer function. It is a bug you miss when reading with a decorator in mind.

**A macro does not know types.** A decorator gets real type objects from `f.__annotations__` and sees through aliases.

```python
UserId = int

@dataclass
class User:
    id: UserId

User.__annotations__      # {'id': <class 'int'>}
```

Here a Rust derive macro sees only the text `UserId`.

**What to watch for as a Python developer.**

- `getattr`, `__dict__` and `inspect`, which go through field names at run time, do not exist in Rust. When you need that, look for a derive: `serde` for JSON, `clap` for command line arguments.
- Most people only **use** procedural macros. Making one is for when you repeat the same `impl` for many types and its content depends on the fields.
- A function with `#[...]` on it, such as `#[tokio::main]` or `#[test]`, may not be what is written. If something is odd, look at the expanded code with `cargo expand`.
