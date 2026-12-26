A Python `str` is **a sequence of code points**, and a Rust `String` is **a sequence of UTF-8 bytes**. Most of the differences come from that.

| | Python `str` | Rust `String` |
|---|---|---|
| `len("한글")` | 2, the number of code points | `"한글".len()` is 6, the number of bytes |
| `s[0]` | the first code point | compile error |
| `s[0:3]` | three code points | `&s[0..3]` is three bytes; panics off a boundary |
| `for c in s` | the code points one by one | `for c in s.chars()`; `s` as it is does not compile |
| Changing it | not possible; every method returns a new `str` | `push_str` and others change it in place |
| `a + b` | a new `str`; `a` and `b` are untouched | `a` is moved |

The closest thing to Python's `len` is `s.chars().count()`. To see the number of bytes in Python, use `len(s.encode())`.

Python's way is not the more accurate one. A code point is not what a person sees as a character either.

```python
a = "한"                    # 한
b = "한"        # 한, as three jamo
print(len(a), len(b), a == b)   # 1 3 False
```

Both languages treat these as different strings. Where Rust differs is that it makes the code say **which is being counted**: bytes, `char`s, or visible characters.

A mistake people coming from Python often make is discarding a return value.

```python
name = "  Ferris "
name.strip()        # nothing happens, and nothing warns
```

Every Python `str` method returns a new value, so this mistake happens in Python just the same. Rust mixes methods that change in place with methods that return a new value, which makes it easier to confuse them, but rustc warns about a discarded return value.
