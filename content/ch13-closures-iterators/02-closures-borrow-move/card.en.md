## The one-line model

**A closure captures only as much as its body needs. A shared reference if it only reads, a mutable reference if it changes something, the value itself if it needs the value. With `move` it always takes the value.**

These are the three ways a function takes a parameter. The difference is that for a closure the choice is not written in a signature. **The body decides it.**

| What the body does | What is captured | Outside, while the closure is in use, the variable |
|---|---|---|
| reads. `println!("{list:?}")` | `&list` | can be read |
| changes. `list.push(7)` | `&mut list` | cannot be read or changed |
| has `move` in front | `list` itself | cannot be used. It has moved |

## The borrow lasts from the definition to the last call

A closure borrows when it is defined and gives back after it is called for the last time. Code in between is under the borrow rules of chapter 4, unchanged.

```rust
let mut list = vec![1, 2, 3];
let mut add_seven = || list.push(7);   // borrows &mut list here

println!("{list:?}");                  // E0502: still lent out
add_seven();                           // the last call
println!("{list:?}");                  // OK. The borrow is over
```

The line that defines the closure has no `&mut` written in it. That there is a borrow is known only by reading the body.

A closure that changes a value uses the `&mut` inside it on every call, so the variable holding the closure needs `mut` as well: `let mut add_seven`.

## move: do not borrow, take

With `move`, ownership of the value goes into the closure even if the body only reads it.

```rust
let show = move || println!("{list:?}");
// below this line, list cannot be used
```

It is needed **when the closure may live longer than the variable.**

| Situation | Without `move` |
|---|---|
| passed to `thread::spawn(\|\| ...)` | `E0373`. The new thread may run longer than `main` |
| a function returns the closure | `E0373`. Local variables are gone when the function ends |

In both cases rustc suggests adding `move`.

A `Copy` type is not moved. It is **copied.** When a `move` closure captures an integer `count`, the closure has a `count` of its own, and the outer `count` stays where it is, still usable. Changes made inside the closure are not visible outside.

## The reviewer's checkpoints

- **Is a captured variable used between the closure's definition and its last call?** The compiler stops it, and what is left behind is a `clone` or a `move` added to make the error go away.
- **Does a closure with `move` change a `Copy` value?** That is a counter that never goes up. It compiles.
- **A `clone` before `move`.** `let for_thread = list.clone();` followed by a `move` closure is a normal idiom. It hands over a copy when the original is still needed.
- **Is `move` needed at all?** A closure called right away in the same function mostly does not need it. If it is there, the variable cannot be used afterwards.
