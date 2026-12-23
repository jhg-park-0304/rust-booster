Python slicing **creates a new object by copying**, counts length in characters, and quietly truncates when the range is too large. Rust differs on all three.

```python
s = "héllo"
len(s)       # 5
s[0:2]       # 'hé'      a new string
s[0:100]     # 'héllo'   no error past the end
```

| | Python | Rust |
|---|---|---|
| `len(s)` | number of characters | number of bytes |
| Slicing | copies into a new object | a view into the original. No copy |
| Slice past the end | silently truncated | panic |
| Cutting through a character | cannot happen | panic |
| Modifying the original while a slice exists | fine, the slice is a copy | compile error |

The closest Python concept to a Rust slice is `memoryview`: it looks into the original buffer without copying, and the original has to stay alive.

Writing `s[:n]` out of Python habit gives you, in Rust, "code that dies when the input is short or not ASCII". It is the first place to be suspicious in review.
