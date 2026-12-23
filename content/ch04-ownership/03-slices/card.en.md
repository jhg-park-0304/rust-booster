## The model in one line

**A slice is a `(pointer, length)` pointing at part of someone else's data. It does not own and it does not copy.**

## `String` and `&str`

| Type | What it is |
|---|---|
| `String` | owns a heap buffer. Can grow and shrink |
| `&str` | borrows a range of UTF-8 bytes that live somewhere. Called a string slice |

```rust
let s = String::from("hello world");
let hello = &s[0..5];   // points at the first 5 bytes of s's buffer. No copy
let world = &s[6..];    // from byte 6 to the end
```

A string literal such as `"hi"` is also a `&str`. It points at data stored inside the program.

A slice is a reference, so the borrow rules apply unchanged. While `hello` is alive, `s` cannot be modified. Arrays and `Vec` have the same thing, with the type `&[T]`.

## Two traps

1. **Indexes are bytes, not characters.** `"é".len()` is 2 and `"한".len()` is 3. If a boundary of `&s[a..b]` falls in the middle of a character, it panics.
2. **Going out of range panics.** It is not a compile error; the program dies at runtime. `&s[..10]` panics when `s` is shorter than 10 bytes.

There are ways that do not panic. `s.get(a..b)` returns `None` on failure, and `s.chars()` iterates by character.

## Syntax you need to read this

| Code | How to read it |
|---|---|
| `&s[a..b]` | from byte `a` up to but not including `b`. Also `a..`, `..b`, `..` |
| `fn f(s: &str)` | the standard signature for a function that borrows a string to read |
| `f(&my_string)` | `&String` converts to `&str` automatically |
| `fn f(v: &[i32])` | accepts both `Vec` and arrays |
| `s.len()` | number of bytes |
| `s.chars().count()` | number of characters |
| `b' '` | a literal for a single byte |

## Reviewer's checkpoints

- **Is a parameter `&String` or `&Vec<T>`?** Changing it to `&str` or `&[T]` accepts more arguments and loses nothing. `&mut Vec<T>`, when the length must change, is the exception.
- **On seeing `s[a..b]`, ask two things.** Can the range exceed the length? Can a boundary fall inside a character? Look for where the input is guaranteed to be ASCII.
- **Is `.len()` being used as a character count?**
- **A returned slice borrows the original.** The original must not disappear or be modified first.
