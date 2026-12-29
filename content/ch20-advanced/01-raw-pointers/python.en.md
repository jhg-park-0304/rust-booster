Python code never deals with memory addresses. But the moment you use `ctypes` or a C extension, Python has the same problem. The difference is **whether the boundary is marked in the code**.

| | Python | Rust |
|---|---|---|
| Ordinary code | Addresses are out of sight | References, checked by rustc |
| Working with addresses directly | `ctypes` | Raw pointers |
| A mark at the dangerous place | None. It looks like any function call | `unsafe` |
| Reading a bad address | The whole interpreter may die | UB |

**`ctypes` is `unsafe` without the mark.**

```python
import ctypes
ctypes.string_at(0)      # a segmentation fault, not an exception. try/except cannot catch it
```

```python
numbers = (ctypes.c_int * 3)(1, 2, 3)
p = ctypes.cast(numbers, ctypes.POINTER(ctypes.c_int))
p[2]      # 3
p[5]      # not an IndexError. Some integer that happened to be in the memory next to it
```

`p[5]` is wrong code, and it returns an integer. That is what UB looks like. To do the same in Rust you have to write `unsafe`, so a reviewer can find every such place by searching for that word.

**A safe abstraction is what numpy does.** Inside numpy there are C pointers, but `a[10]` checks the range and raises an `IndexError`. The user does not need to know the inside. Rust's `Vec` is likewise a raw pointer inside and a checked API outside.

**What a Python developer should watch for.**

- In Python, `items[0], items[-1] = items[-1], items[0]` swaps two places at once. In Rust, making `&mut a[0]` and `&mut a[2]` together is `E0499`. Do not think of `unsafe` here. There are `a.swap(0, 2)` and `split_at_mut`.
- "The message says an `unsafe` block is required, so I will add one" is the most common mistake. Read that message as "the documentation has a condition to meet before calling this".
- If you are used to `IndexError`, you expect every out-of-range access to end in an exception. Rust's `v[i]` panics, but `get_unchecked(i)` and `*p.add(i)` say nothing.
