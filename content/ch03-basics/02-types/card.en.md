## The one-line model

**The type of every value is fixed at compile time, and types never convert into each other on their own.**

Most types are inferred by the compiler, so they are hard to see in the code. But each type has a fixed range, and that range decides whether the code is right or wrong.

## Single-value types

| Type | Range and notes |
|---|---|
| `i32` | the default integer type. About ±2.1 billion |
| `i64` | about ±9.2 quintillion |
| `u8` | 0 to 255 |
| `u32` | 0 to about 4.2 billion |
| `usize` | the type for lengths and indexes. No negatives |
| `f64` | the default floating-point type |
| `bool` | `true`, `false` |
| `char` | one character, in single quotes: `'x'` |

`i` is signed and `u` is unsigned. The number is the bit count.

## Three rules of integer arithmetic

```rust
7 / 2          // 3. Dividing integers drops the fraction
-7 / 2         // -3. It drops toward zero
250u8 + 10     // 260 does not fit a u8: overflow
```

- **Integer division truncates.** So `a / b * 100` and `a * 100 / b` give different results.
- **Leaving the range is an overflow.** A debug build panics; a release build quietly wraps around to another value. Neither is the result you wanted. An expression the compiler can work out ahead of time, like the one above, is caught as a compile error; a value that depends on input shows up only at run time.
- **Dividing by zero always panics.**

## Conversions are written out

You cannot mix integers and floats in a calculation, and you cannot mix integers of different types either. A conversion is written with `as`.

```rust
let n = 10;
let x = n as f64 * 2.5;     // 25.0
let b = 300 as u8;          // 44. The part that does not fit is cut off
```

`as` **never fails**. When the value does not fit the target type, you get a truncated value and no error.

## Compound types

```rust
let point = (3, -1.5, 'x');     // tuple. The types may differ
let (a, b, c) = point;          // take it apart in one go
let first = point.0;            // access by position

let days = ["mon", "tue", "wed"];   // array. One type, fixed length
let zeros = [0; 4];                 // [0, 0, 0, 0]
let d = days[1];                    // "tue"
let n = days.len();                 // 3
```

An array index has to be a `usize`, and an index out of range **panics at run time**.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `let x: u8 = 5;` | a declaration with the type written out |
| `[i32; 3]` | the type of an array of three `i32` |
| `(i32, f64)` | the type of a tuple of an integer and a float |
| `x as f64` | convert `x` to `f64` |
| `60_000` | the same as `60000`. `_` is a separator for readability |
| `let (a, _) = pair;` | the value in the `_` position is discarded |

## Reviewer's checkpoints

- **Does a division come before a multiplication?** With integers, `done / total * 100` is almost always 0.
- **Can the value leave the range of its type?** `u8` stops at 255 and `u32` at about 4.2 billion. One multiplication gets there easily.
- **Is an unsigned value subtracted from another?** `len() - n` goes below zero when `n` is larger, which is an overflow.
- **At every `as`, check that the value fits the target type.** If it does not, neither the compiler nor the running program says anything.
- **Where does the `i` in `a[i]` come from?** An input that puts it out of range is a panic.
- **Can it divide by zero?**
