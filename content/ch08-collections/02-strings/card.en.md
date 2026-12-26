## The one-line model

**A `String` is a `Vec` of bytes encoded as UTF-8.** Lengths and positions count bytes, and to see characters you go through `.chars()`.

## One character is not one byte

| Character | Bytes in UTF-8 |
|---|---|
| `a` | 1 |
| `é` | 2 |
| `한` | 3 |
| `🦀` | 4 |

`"rust".len()` is 4 and `"러스트".len()` is 9. `len()` is not a number of characters.

## Three units for looking at a string

| Unit | How to get it | Note |
|---|---|---|
| byte | `s.len()`, `s.bytes()` | what is really in memory |
| `char` | `s.chars()` | one Unicode code point, 1 to 4 bytes |
| what a person sees as a character | not in the standard library | several `char`s may display as one character |

That the third is a separate thing matters. `한` can be written as one `char`, and also as the three jamo `ᄒ`, `ᅡ`, `ᆫ` in a row. They look the same on screen, and both the bytes and the number of `char`s differ.

## Why there is no indexing

```rust
let s = String::from("hello");
let h = s[0];       // compile error
```

There is no settling whether `s[0]` means a byte or a character, and a character would have to be counted from the start, so it cannot be found directly the way a `Vec` index can. Rust makes you write which one you want.

| Code | Gives |
|---|---|
| `s.chars().next()` | the first `char`, as `Option<char>` |
| `s.chars().nth(i)` | `char` number `i`, as `Option<char>`; counts from the start |
| `s.as_bytes()[i]` | byte number `i`, a `u8` |
| `&s[a..b]` | the `&str` from byte `a` up to `b`; **panics** off a character boundary |

## Building and joining

```rust
let mut s = String::from("ab");
s.push('c');                    // one char
s.push_str("de");               // a &str
let t = s + "!";                // s is moved
let u = format!("{t}-{}", 1);   // moves nothing
```

The left side of `+` is a `String` and the right side a `&str`. It takes over the buffer of the left side and appends to it, so the left variable cannot be used afterwards.

## Methods that change in place and methods that return a new value

| | Methods |
|---|---|
| change in place (`&mut self`) | `push`, `push_str`, `insert`, `truncate`, `clear` |
| return a new value (`&self`) | `to_uppercase`, `to_lowercase`, `replace`, `trim`, `repeat` |

A method in the second row has done nothing useful unless the value it returns is kept. rustc says so with a warning.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `'a'` / `"a"` | one `char` / a string |
| `s.chars()` | yields the `char`s one by one: `for c in s.chars()` |
| `s.chars().count()` | number of `char`s |
| `s.char_indices()` | yields `(starting byte position, char)` one by one |
| `c.len_utf8()` | number of bytes this `char` takes |
| `format!("{a}{b}")` | builds a `String` with the same formatting as `println!` |
| `"\u{d55c}"` | a character written by its code point number; this one is `한` |

## Reviewer checkpoints

- **`.len()` used as a number of characters.** In length limits, truncation and alignment, check that bytes are not being taken for characters.
- **The `a` and `b` in `&s[a..b]`.** Positions returned by `find` or `char_indices` are character boundaries. A constant, or a computed value such as `len() - n`, can panic on input that is not ASCII.
- **Test data.** Is it all ASCII? Is there any Hangul, accent or emoji in it?
- **Where strings compared with `==` come from.** File names and user input can look the same and differ in bytes.
- **A discarded `trim()`, `to_uppercase()` or `replace()`.** Read the warnings.
- **`s = s + ...` inside a loop.** `push_str` or `format!` states the intent better.
