## The one-line model

**A struct can do only what you asked for.** Printing, cloning, copying and comparing work only where `derive` turned them on. Passing a struct is the same choice as for any value: move, `&` or `&mut`.

## Three ways to pass one to a function

| Signature | Call | What the function does | The caller |
|---|---|---|---|
| `fn f(r: &Rectangle)` | `f(&rect)` | reads fields | can keep using it |
| `fn f(r: &mut Rectangle)` | `f(&mut rect)` | changes fields | can keep using it. The value may have changed |
| `fn f(r: Rectangle)` | `f(rect)` | takes it | can no longer use it |

Reaching a field through a reference is written `r.width`, with no `*`.

## derive

```rust
#[derive(Debug, Clone, PartialEq)]
struct Rectangle {
    width: u32,
    height: u32,
}
```

`#[derive(...)]` above a struct definition asks the compiler to generate the implementation of those capabilities.

| derive | What becomes possible | Condition |
|---|---|---|
| `Debug` | printing with `{:?}`, `{:#?}` and `dbg!` | every field is `Debug` |
| `Clone` | making a copy with `.clone()` | every field is `Clone` |
| `Copy` | assignment and function calls copy instead of moving | every field is `Copy`. `Clone` must be derived as well |
| `PartialEq` | comparing with `==` and `!=` | every field is `PartialEq` |

- `Display`, which prints with `{}`, cannot be derived. It has to be implemented by hand.
- With even one `String` or `Vec` field, `Copy` cannot be derived.
- Deriving `Clone` leaves assignment a move. A copy exists only when `.clone()` is called.

## `dbg!`

```rust
let width = dbg!(30 * scale);   // stderr: [src/main.rs:9:17] 30 * scale = 60
dbg!(&rect);                    // lend a struct
```

`dbg!` prints the file, line, expression and value to stderr and **returns the value.** It takes ownership of its argument, so `dbg!(rect)` moves `rect`.

## Borrowing field by field

Inside one function, different fields can be borrowed separately.

```rust
let name = &player.name;
let score = &mut player.score;      // a different field, so this is fine
```

Calling a function that takes `&mut player` borrows the whole struct, so it cannot be called while `name` is alive.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `#[derive(Debug)]` | generates a `Debug` implementation for the type right below |
| `{:?}` / `{x:?}` | prints in `Debug` format |
| `{:#?}` | prints in `Debug` format, one field per line |
| `dbg!(expr)` | prints the expression and its value to stderr and returns the value |
| `fn f(mut p: Point)` | a parameter received by value can be changed inside the function. It has nothing to do with the caller |

## Reviewer's checkpoints

- **Does a function that only reads take the struct by value?** Taking `&` lets the caller keep using it.
- **Does a function that takes `&mut` really change anything?** If not, `&` is enough, and it puts fewer constraints on the caller.
- **A function that takes a `Copy` struct by value and modifies it.** What it modified is a copy. It should return the result or take `&mut`.
- **A `.clone()` on a whole struct.** Check whether everything is being duplicated when one field is all that is needed.
- **A struct without `Debug`.** It cannot be printed in logs or test failure messages. Most structs that hold data should have it.
- **A leftover `dbg!`.** It is a trace of debugging.
