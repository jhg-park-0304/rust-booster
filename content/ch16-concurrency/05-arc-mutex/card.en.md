## The one-line model

**`Arc<T>` lets several threads own one value together, and `Mutex<T>` lets only one thread at a time change it. The two solve different problems.**

```rust
use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();

for _ in 0..4 {
    let counter = Arc::clone(&counter);      // one more owner
    handles.push(thread::spawn(move || {     // that owner moves into the thread
        *counter.lock().unwrap() += 1;       // lock, change, unlock at the end of the statement
    }));
}
```

## What the compiler stops, one after another

| The code you want to write | What the compiler says | What is missing |
|---|---|---|
| Give the same value to each thread with `move` inside a loop | `E0382` value moved ... in previous iteration of loop | There is only one owner. `Arc` |
| Add owners with `Rc` and send them to threads | `E0277` `Rc<...>` cannot be sent between threads safely | The way it counts is not safe across threads. `Arc` |
| Change the value inside an `Arc` | `E0596` cannot borrow data in an `Arc` as mutable | `Arc` gives only `&`. `Mutex` |

`Arc<Mutex<T>>` is what you get after passing these three errors in turn. Each layer of the type is the answer to one problem.

## Side by side with chapter 15

| One thread | Several threads |
|---|---|
| `Rc<T>` | `Arc<T>` |
| `RefCell<T>` | `Mutex<T>`, or `RwLock<T>` when it is mostly reads |
| `Rc<RefCell<T>>` | `Arc<Mutex<T>>` |
| `Cell<u32>` | an atomic type such as `AtomicU32` |

`Arc` has the same API as `Rc`. `Arc::clone(&a)` only raises the count, and `Arc::strong_count(&a)` shows the number of owners. When a thread ends, the `Arc` it had is dropped and the count goes down. A cycle leaks in the same way, and there is a `std::sync::Weak` in the same way.

## When Arc alone is enough

**If the threads only read, no `Mutex` is needed.**

```rust
let config = Arc::new(load_config());        // Arc<Config>
let worker_config = Arc::clone(&config);
thread::spawn(move || println!("{}", worker_config.name));
```

`Arc<T>` gives a `&T`, and several threads reading at the same time is safe. With a `Mutex` around it, even the reading threads queue up.

## For a single counter, an atomic

```rust
use std::sync::atomic::{AtomicU32, Ordering};

let hits = Arc::new(AtomicU32::new(0));
hits.fetch_add(1, Ordering::Relaxed);        // no lock, no guard
let n = hits.load(Ordering::Relaxed);
```

There is no guard, so there is nothing to get stuck holding, and no poison. It can be used only when **one** value is changed by a single operation. If two values have to change together, it is a `Mutex`.

## What the compiler does not stop: deadlock

Rust rules out data races at compile time. **It does not rule out deadlocks.** The types say "who can reach the value", not "who is waiting for whom".

| Shape | What each waits for |
|---|---|
| Holding a guard, `join` a thread that needs that lock | main for the worker to end, the worker for the lock to be released |
| Thread 1 locks A then B, thread 2 locks B then A | each holds one and waits for the other's |
| Holding a guard, wait in `recv()`, while the sender needs that lock | the receiver for a message, the sender for the lock |

## Reviewer's checkpoints

- **Is the `Arc<Mutex<T>>` really needed?** If the threads only **give back** a result, the value of `join()` or a channel is enough. If the threads end inside a scope, borrow with `thread::scope`. Shared state is for when there is no other way.
- **Is the `Arc::clone` before the `spawn`?** Cloning inside the closure moves the original in first.
- **Places that wait while holding a guard.** Look for a `join()`, a `recv()` or another `lock()` inside the scope of a guard.
- **Do all places that take two or more locks take them in the same order?** One place with a different order makes a deadlock possible.
- **Are values that have to change together each in their own `Arc<Mutex<_>>`?** Put them in one `Mutex` as a struct.
- **A counter such as `Arc<Mutex<u32>>`.** See whether an atomic is enough.
- **Is there a `Mutex` around a value that is only read?** `Arc<T>` alone does it.
