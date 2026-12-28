## The one-line model

**An `Rc<T>` gives one value several owners and counts them. The value is cleaned up the moment the count reaches 0, that is, when the last owner goes away.**

```rust
use std::rc::Rc;

let a = Rc::new(String::from("shared"));   // count 1
let b = Rc::clone(&a);                     // count 2. Points at the same String
```

Rc is short for reference counting.

## Why it is needed

The rule so far has been "a value has one owner". That is enough most of the time, but there are cases where it cannot be decided at compile time which side will finish first.

| Situation | Problem |
|---|---|
| two lists share the same tail | with `Box`, only one list can own the tail. `E0382` |
| several orders point at one customer | which order should own the customer? |
| several edges reach one node of a graph | the node has to live until the last edge is gone |

References (`&T`) can solve this too, but then someone has to be the owner, and lifetimes have to prove that the owner outlives the rest. `Rc` puts that decision off until run time. Everyone is an owner, and whoever is left last cleans up.

## clone raises the count

```rust
let b = Rc::clone(&a);
```

`Rc::clone` **does not copy the value.** It makes one more address and raises the count by 1. The cost is the same however large the value inside is.

| Code | What it does | Count |
|---|---|---|
| `Rc::clone(&a)` | makes one more owner pointing at the same value | +1 |
| `a.clone()` | the same. `Rc`'s `clone` is called | +1 |
| `(*a).clone()` | copies the whole value inside | unchanged |
| an owner goes away | | -1 |

`a.clone()` and `Rc::clone(&a)` do the same thing. The convention is to write `Rc::clone(&a)`, so that a reader sees at once that this is "raising a count, not an expensive copy".

The current count is read with `Rc::strong_count(&a)`.

## Two restrictions

**It is read-only.** Through an `Rc<T>` you can get only a `&T`. With several owners, the one changing the value would be changing a value the other owners are looking at, and the borrowing rules stop that.

```rust
let scores = Rc::new(vec![1, 2, 3]);
scores.push(4);    // E0596: cannot borrow data in an `Rc` as mutable
```

To share and change, use `RefCell<T>` with it (15.5).

**It is for use within one thread.** Raising and lowering the count is not safe across threads. Trying to send one to another thread does not compile: `E0277`. For sharing between threads, use `Arc<T>` (chapter 16).

## Reviewer's checkpoints

- **Is the `Rc` really needed?** If the structure settles on one owner, hold the value plainly or in a `Box`, and let the rest borrow with `&`. `Rc` is the answer to "we do not know who will be last".
- **What does `.clone()` copy?** If `a` is an `Rc` the count goes up, and if `a` is a `Vec` the whole thing is copied. Only the type tells. Written as `Rc::clone(&a)`, the reader does not have to look the type up.
- **`(*a).clone()` and `a.as_ref().clone()`.** A value that was meant to be shared is being copied. Check whether that is intended.
- **Code that tries to change a value wrapped in `Rc`.** `Rc<T>` alone cannot. Judge whether `Rc<RefCell<T>>` is needed, or whether the sharing is not needed at all.
- **When is the value cleaned up?** A value in an `Rc` is not tied to the scope of any one variable. Every owner has to be followed. If the owners point at each other, it is never cleaned up (15.6).
