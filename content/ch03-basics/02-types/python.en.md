Python's `int` has no size limit, and number types change by themselves when needed. A Rust number is a slot of a fixed size, and moving it to another slot has to be written out.

```python
2 ** 100         # just works. An int grows as far as it needs
7 / 2            # 3.5. Dividing ints gives a float
-7 // 2          # -4. It rounds down
10 * 2.5         # 25.0. The int becomes a float on its own
scores[-1]       # the last element
```

| | Python | Rust |
|---|---|---|
| Size of an integer | unlimited | fixed per type. Going past it is an overflow |
| `7 / 2` | `3.5` | `3` |
| `-7 / 2` (`//` in Python) | `-4` (rounds down) | `-3` (rounds toward zero) |
| `-7 % 2` | `1` | `-1` |
| integer × float | converts automatically | a compile error. You write `as f64` |
| Negative index | counts from the end | does not exist. An index is a `usize` |
| Index out of range | an `IndexError` exception | a panic |
| list / array | variable length, mixed types | an array has a fixed length and one type |

The one to watch is **overflow**. In Python an integer calculation is wrong only when the logic is wrong; in Rust correct logic still goes wrong when the value leaves the range of its type. "How large can this value get?" is a question Python never made you ask.

`int(3.99)` giving `3` matches Rust's `3.99 as i32`. A conversion that can fail, like Python's `int("abc")`, is not done with `as` but in another way, covered in a later chapter.
