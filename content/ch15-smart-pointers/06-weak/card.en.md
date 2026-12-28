## The one-line model

**When two `Rc`s point at each other, the count can never reach 0, and the values are never cleaned up. Changing one side to a `Weak` breaks the cycle. A `Weak` only points. It does not own.**

## How a cycle comes about

An `Rc<T>` cleans the value up when the count reaches 0. But if `a` owns `b` and `b` owns `a`, this happens.

```text
variable a ──> [ Node a ] ──> [ Node b ] <── variable b
                   ^              │
                   └──────────────┘

after main ends:

               [ Node a ] ──> [ Node b ]        both at count 1
                   ^              │              nobody can reach them
                   └──────────────┘
```

Even with the variables gone, each holds the other's count at 1. `Drop` is not called, and the memory stays until the program ends. This is a **memory leak.**

Making a cycle needs a way to change the inside of an `Rc` after making it, so in practice it happens where `Rc` and `RefCell` are together.

**Rust does not prevent this.** A leak is within "memory safe". Unlike reading freed memory or freeing twice, leaving something uncleaned never touches wrong memory. The compiler, the run-time checks and the output all say nothing.

## Weak

```rust
use std::rc::{Rc, Weak};

let strong = Rc::new(String::from("data"));
let weak: Weak<String> = Rc::downgrade(&strong);
```

| | `Rc<T>` | `Weak<T>` |
|---|---|---|
| Made with | `Rc::new`, `Rc::clone` | `Rc::downgrade(&rc)`, `Weak::new()` |
| Count it raises | strong | weak |
| Keeps the value alive? | yes | **no** |
| Reaching the value | directly. `rc.field` | `weak.upgrade()` returns an `Option<Rc<T>>` |

The condition for the value to be cleaned up is **a strong count of 0.** The weak count has nothing to do with it. So the value a `Weak` points at may already be gone, and it has to be checked with `upgrade()` before use.

```rust
match weak.upgrade() {
    Some(rc) => println!("{rc}"),      // alive. It cannot go away while rc is held
    None => println!("gone"),          // already cleaned up
}
```

"The value pointed at may not be there" shows in the type as an `Option`. Code that leaves the check out does not compile.

## Which side is the Weak one?

**The owning direction is `Rc`, and the direction back up is `Weak`.**

```rust
struct Node {
    children: RefCell<Vec<Rc<Node>>>,    // a parent owns its children
    parent: RefCell<Weak<Node>>,         // a child only points at its parent
}
```

| Relation | Owns (`Rc`) | Only points (`Weak`) |
|---|---|---|
| tree | parent → child | child → parent |
| doubly linked list | previous → next | next → previous |
| observer | registrant → observer | subject → observer |
| cache | user → value | cache → value |

The question to ask is "when this goes away, should that go away too?" When a parent goes away its children should, but a child going away must not take the parent with it.

## Reviewer's checkpoints

- **Does a type that holds an `Rc` point (directly or in a roundabout way) at its own type?** With `Rc` on both sides, as in `struct Node { parent: Option<Rc<Node>>, children: Vec<Rc<Node>> }`, the structure is one that can form a cycle.
- **A leak does not appear in test output.** The program prints the same values and ends normally. Whether `Drop` was called, and whether the memory of a long-running program grows, have to be looked at separately.
- **If a type that leaves work to `Drop` ends up in a cycle,** that work does not happen. Flushing a file, closing a connection, releasing a lock are silently skipped.
- **How is the `None` of `upgrade()` handled?** `.upgrade().unwrap()` is an assumption that "the parent is certainly alive". See whether the structure guarantees that assumption or whether it is a candidate for a panic.
- **A design that comes to need layers of `Rc`, `RefCell` and `Weak`** is a signal to consider another representation. With the nodes in a `Vec<Node>` pointing at each other by index (`usize`), the owner is the one `Vec`, and there is no cycle and no leak.
