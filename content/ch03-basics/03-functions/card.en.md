## The one-line model

**The last expression of a block is the value of that block. A semicolon throws the value away.**

A function's return value, the result of an `if` and the value that goes into a `let` are all decided by this one rule.

## Signatures

```rust
fn area(width: u32, height: u32) -> u32 {
    width * height
}
```

- Parameter types are **mandatory**. They are not inferred.
- The return type comes after `->`.
- Without `->` the function returns no value. Precisely, it returns the empty value `()`, called unit.

The signature alone shows everything about "what goes in and what comes out". Read the signature before the body.

## Statements and expressions

| | Examples | Value |
|---|---|---|
| expression | `x + 1`, `area(2, 3)`, `{ ... }`, `if c { a } else { b }` | has one |
| statement | `let x = 5;`, `x + 1;` | has none |

Put a semicolon after an expression and it becomes a statement; the value is thrown away.

```rust
fn plus_one(x: i32) -> i32 {
    x + 1          // the return value
}

fn broken(x: i32) -> i32 {
    x + 1;         // the value was thrown away. Nothing to return, so a compile error
}
```

A block in `{ }` is an expression too.

```rust
let y = {
    let a = 3;
    a * 2          // the value of the block. y is 6
};
```

## `return`

`return` is for **leaving early** from the middle of a function. By convention it is not used on the last line.

```rust
fn clamp(n: i32) -> i32 {
    if n < 0 {
        return 0;      // leaves early
    }
    n                  // the last expression is the return value
}
```

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `fn f(a: i32) -> bool` | a function that takes an `i32` and returns a `bool` |
| `fn f(a: i32)` | a function that returns no value. Its return type is `()` |
| `()` | unit. The value that stands for "no value" |
| `return x;` | end the function now and return `x` |
| `println!("{x:?}")` | print in debug format. It can print values such as `()` |

## Reviewer's checkpoints

- **Is there a semicolon on the last line of the function?** If so, that value is not returned.
- **Does every path return a value?** Look at an `if` with no `else`, and at the last line reached after every condition has been passed.
- **Does a function that computes a value have `->`?** Without it the computed value is thrown away.
- **Do the caller's types match the signature?** Even passing a `u8` where a `u32` is expected does not happen on its own.
- **`return x;` on the last line.** Not wrong, but the convention is to write `x`. It is a nit.
