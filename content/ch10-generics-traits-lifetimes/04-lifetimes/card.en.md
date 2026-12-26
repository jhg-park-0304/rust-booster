## The one-line model

**A lifetime annotation writes a relation between references into a signature.** It says "the reference returned is borrowed from this argument". It does not change how long any value lives.

## Why it has to be written

The rule of chapter 4 stands. A reference cannot outlive the value it points at. Inside one function rustc checks this by looking at the scopes.

Across a function call things change. **When checking a call, rustc reads only the signature of the function, never its body.**

```rust
fn longest(x: &str, y: &str) -> &str
```

This signature does not say whether the `&str` returned comes from `x` or from `y`. There is no way to settle how long the caller may use the result, so it does not compile.

## The notation

```rust
fn longest<'a>(x: &'a str, y: &'a str) -> &'a str
```

| Code | How to read it |
|---|---|
| `<'a>` | declares a lifetime blank called `'a`. It sits where a generic's `<T>` sits |
| `&'a str` | a `&str` valid for `'a` |
| `&'a mut String` | a `&mut String` valid for `'a` |
| `&'a str` as the return | a reference borrowed from the arguments marked `'a` |

The whole reads "the reference returned is valid only while `x` and `y` are **both** valid".

## What a signature says

| Signature | What the result is tied to | How long the caller may use the result |
|---|---|---|
| `fn f<'a>(x: &'a str, y: &'a str) -> &'a str` | both `x` and `y` | until whichever goes away first |
| `fn f<'a>(x: &'a str, y: &str) -> &'a str` | `x` only | until the value behind `x` goes away. `y` does not matter |
| `fn f(x: &str, y: &str) -> String` | nothing | no limit. The result owns its value |

## Checked in two directions

A signature is a contract between the body and the caller. rustc checks each side separately.

| Where | What is checked | If broken |
|---|---|---|
| the body | does it return only references that come from the arguments the signature promised? | E0621 for returning an argument without `'a`, E0515 for pointing at a local variable |
| the caller | is the result used only within the promised span? | E0597 when the original goes away first, E0502 when the original is changed in the meantime |

What the body really returns plays no part in checking the caller. Even if the body always returns `x`, when the signature puts `'a` on `y` too, the caller has to keep `y` alive as long as the result.

## What a lifetime annotation does not do

- **It does not make a value live longer.** A value made inside a function is gone when the function ends. No annotation lets a reference to it be returned. Return an owned value such as a `String` instead.
- **It does not change what the program does.** Lifetimes are used at compile time only and leave nothing in the executable.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `'a` | the name of a lifetime. It starts with one single quote. By convention names are short: `'a`, `'b` |
| `fn f<'a, T>(x: &'a T)` | declares a lifetime blank and a type blank together. Lifetimes come first |
| `text.as_str()` | borrows a `&str` from a `String`. The same job as `&text` |

## The reviewer's checkpoints

- **Where does the returned reference come from?** Find the arguments carrying the same `'a` as the return type. Those are the originals the result borrows.
- **Is more tied than needed?** If the body returns only what comes from `x` and `y` carries `'a` too, callers have to borrow `y` for longer with no reason.
- **rustc's suggestion is one way.** The help for E0106 puts the same `'a` on every reference. That compiles, and may not be the narrowest promise.
- **While the result is alive, the original is borrowed.** Code that holds a result for long cannot change the original in that time.
- **Was a lifetime error removed with `String` or `.clone()`?** That may be the right fix. Check whether it brought a copy, and whether the value really needs to be owned.
