Python also writes `_` in a place it does not use, but that is a convention, and `_` is **an ordinary variable**. Rust's `_` is syntax and not a variable. That difference gives opposite results for how long a value lives.

| | Python | Rust |
|---|---|---|
| `_` is | a variable named `_`. It receives the value | not a variable. It receives nothing |
| `_ = make()` / `let _ = make();` | the object is bound to `_` and **stays alive** | the value is **dropped** at the end of that statement |
| Reading `_` later | allowed. You get whatever was last put in | not allowed. It cannot be used as an expression |
| `_x` | a name that is only a convention | an ordinary variable. The value is moved into it |
| Skipping the rest | `first, *_, last = t`. `_` becomes a list | `(first, .., last)`. Nothing is created |
| Using it twice | `SyntaxError: multiple starred expressions in assignment` | `..` can only be used once per tuple pattern |
| `_` inside `match` | a real wildcard here only. It does not bind | a wildcard everywhere |

**An object put in `_` is alive.**

```python
_ = Step("parse")        # begin parse
print("working")         # working
_ = None                 # end parse  <- only here does it go away
```

Python's `_ = Step("parse")` is the same as `x = Step("parse")`. The object lives until `_` is made to point at something else. Rust's `let _ = begin("parse");` is the opposite. The `_` binds nothing, so the value is dropped when that statement ends. The Python habit "I will not use this value, so I park it in `_`" turns into "throw it away now" in Rust. To keep it alive, put a name after the `_`, as in `_guard`.

**`*_` builds a list.**

```python
first, *_, last = (71, 69, 70, 68, 72)
print(_)                 # [69, 70, 68]
```

The skipped values are put into a new list. Rust's `..` does nothing at all for the positions it skips.

**What a Python developer should watch for.**

- In Rust `_text` is not "a throwaway name". `if let Some(_text) = note` moves the `String` into `_text`, and after that `note` cannot be used (`E0382`). In Python the original object stays whatever name you attach, so there is no such difference.
- Python's dict patterns and class patterns always ignore the keys and attributes that are not written. A Rust struct pattern ignores them only when `..` is written, and without it a missing field is `E0027`. Only on the Rust side can "has everything been handled?" be left to the compiler.
- In the Python REPL `_` is the last result, and in code that uses gettext `_()` is the translation function. Rust's `_` has no such uses.
