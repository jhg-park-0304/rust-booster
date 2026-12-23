## The model in one line

**A reference borrows a value; the owner does not change. At any moment there can be many reading references or one writing reference, never both.**

## Borrowing: `&` and `&mut`

```rust
fn len(s: &String) -> usize { s.len() }     // borrows to read
fn add(s: &mut String) { s.push('!'); }     // borrows to modify

let mut msg = String::from("hi");
let n = len(&msg);      // this scope still owns msg
add(&mut msg);
```

When the function returns, the borrow ends and `msg` is still usable. This solves the "pass it and lose it" problem from the previous lesson.

## Two rules

1. **Share or mutate, not both.** Any number of `&T` can exist together. Only one `&mut T` can exist, and no other reference may exist alongside it.
2. **A reference cannot outlive the owner.** A reference that would remain after its value is dropped does not compile.

A borrow lasts from where it is created to **where it is last used**, not to the end of the scope. So once the reading references are done, a `&mut` can be created in the same scope.

## Why these rules

```rust
let mut v = vec![1, 2, 3];
let first = &v[0];   // points inside v's heap buffer
v.push(4);           // if there is no room, moves to a new buffer and frees the old one
println!("{first}"); // first would now point at freed memory
```

In C++ this compiles and breaks at runtime. Rust removes this class of bug at compile time with "no mutation while a reading reference is alive".

## Syntax you need to read this

| Code | How to read it |
|---|---|
| `&x` | borrow `x` to read |
| `&mut x` | borrow `x` to modify. `x` must be `let mut` |
| `fn f(s: &String)` | a function that borrows to read. Called as `f(&s)` |
| `fn f(s: &mut String)` | a function that borrows to modify. Called as `f(&mut s)` |
| `*r += 1` | access the value the reference points to |
| `r.len()` | method calls let you leave out the `*` |
| `for x in &v` | iterate by borrowing `v`. `v` remains |
| `for x in v` | iterate by consuming `v`. `v` is moved |

## Reviewer's checkpoints

- **Does this function need ownership?** `&T` to read, `&mut T` to modify, `T` only to store or consume.
- **Is a `&mut` wider than needed?** If a read-only function takes `&mut`, the caller cannot hold any other reference meanwhile.
- **Was a borrow error covered with `.clone()`?** Copying a whole collection to avoid "mutating while iterating" is the typical case.
- **Is the mutation visible at the call site?** `f(&mut x)` says "this call changes `x`". Without it, nothing changes.
