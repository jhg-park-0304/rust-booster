## The model in one line

**Every value has exactly one owner, and the value is dropped the moment its owner goes out of scope.**

There is no GC and no `free`. The compiler tracks "who cleans this value up" from the code alone. Every error in this chapter follows from that one sentence.

## Assignment moves, it does not copy

```rust
let a = String::from("hi");
let b = a;        // ownership moves from a to b. a can no longer be used
```

A `String` keeps three values on the stack, `(pointer, length, capacity)`, and the actual text on the heap. `let b = a` copies only the three stack values and leaves the heap alone. If both stayed valid, the same heap memory would be freed twice at the end of the scope. So Rust invalidates `a`.

A move happens in three places.

| Where | Example |
|---|---|
| Assignment | `let b = a;` |
| Function argument | `consume(a);` |
| Return | `return a;` the caller becomes the new owner |

## The exception: Copy types

Values that live entirely on the stack, such as integers, `bool`, `char` and floats, are simply copied. These types are called `Copy`, and the original variable stays usable after an assignment. Types that own heap memory, such as `String` and `Vec<T>`, are not `Copy`.

When you need an independent copy, you write `.clone()` yourself. It copies the heap data too, so it costs something, which is why it has to appear in the code.

## Syntax you need to read this

| Code | How to read it |
|---|---|
| `String::from("hi")` | create a string on the heap and own it |
| `let b = a;` | move, or copy if the type is `Copy` |
| `a.clone()` | an independent copy, heap included |
| `fn f(s: String)` | calling it takes ownership of the argument |
| `drop(x)` | clean up now instead of waiting for the end of the scope |
| `{ ... }` | a scope. At the closing brace, inner variables drop in reverse order of declaration |

## Reviewer's checkpoints

- **Is a moved value used again?** Look for the original variable after an assignment, a function call or `for x in v`.
- **Stop at every `.clone()`.** Decide whether an independent copy is really needed or whether it was added to silence a compile error.
- **Does a function take `String` by value?** The caller loses that value. Be suspicious unless the function stores or consumes it. The next lesson has the fix.
- **Where is the value dropped?** For files, locks and connections, the place a value drops is the place the resource is released.
