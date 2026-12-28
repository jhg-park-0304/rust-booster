## One-line model

**A `Mutex<T>` holds a value inside and locks it. The only way to the value is `lock()`. While the guard that `lock()` returns is alive, nobody else can get in, and when the guard goes away the lock is released.**

```rust
use std::sync::Mutex;

let total = Mutex::new(0);                  // total is not mut

{
    let mut guard = total.lock().unwrap();  // lock
    *guard += 1;                            // use the value inside through the guard
}                                           // the guard goes away and the lock is released
```

In other languages a lock sits next to the data. Rust's `Mutex` **has the data inside it.** There is no way to the value without locking.

## What lock does

| Fact | Meaning |
|---|---|
| If it is already locked, it **waits** until it is released | Neither a panic nor an error. That thread simply stops |
| It returns a `MutexGuard<T>` | Read and write the value inside through `*guard` (the `Deref` of 15.2) |
| The guard's `Drop` releases the lock | There is no function to call to unlock. It cannot be forgotten (15.3) |
| It takes `&self` | The value inside can be changed even when the `Mutex` is not `mut`, and even when it is shared by `&` |

To check without waiting, use `try_lock()`. If it is locked it returns an `Err` at once.

## How long a guard is alive

| Code | When the lock is released |
|---|---|
| `*m.lock().unwrap() += 1;` | At the end of that statement |
| `let g = m.lock().unwrap();` | When the scope of `g` ends, or at `drop(g)` |
| `let _g = m.lock().unwrap();` | When the scope ends |
| `let _ = m.lock().unwrap();` | Right there, at once |

A guard holds the lock **until the end of its scope, not until its last use.** That differs from the references of chapter 4, and is the same as the `Ref` and `RefMut` of 15.5.

## Side by side with RefCell

| | `RefCell<T>` | `Mutex<T>` |
|---|---|---|
| The call that opens it | `borrow_mut()` | `lock()` |
| If it is already open | panic | waits until it is released |
| The same thread opens it again while holding a guard | panic | **it does not return** |
| From several threads | cannot be used | can be used |

A `Mutex` is a `RefCell` that can be used between threads. When the rule is broken, a `RefCell` dies loudly and a `Mutex` stops quietly.

## Poisoning

If a thread panics while holding a guard, that `Mutex` becomes **poisoned.** Every `lock()` after that returns `Err(PoisonError)`. It is a sign that "this value may have been abandoned halfway through a change".

```rust
let guard = m.lock().unwrap();                               // panics here if poisoned
let guard = m.lock().unwrap_or_else(|e| e.into_inner());     // uses the value anyway
```

`lock().unwrap()` is the choice "if another thread died holding the lock, I die too".

## Reviewer checkpoints

- **A function called while a guard is held in a variable.** If that function locks the same `Mutex` again, it does not return. Methods calling each other is the most common case.
- **What is done while a guard is held.** With file or network I/O, a `sleep` or a long computation in there, every other thread waits for all of it. Take out just the value needed, release the lock, and do the work outside.
- **Code that splits a check and a change across two `lock()` calls.** In `if *m.lock().unwrap() > 0 { *m.lock().unwrap() -= 1; }` another thread can get in between the two `lock()`s. Check and change under one guard.
- **Are values that must change together in different `Mutex`es?** Values that always have to agree, such as a balance and its transaction history, go into one `Mutex` as a struct.
- **`lock().unwrap()` turns a poison into a panic.** The panic of one worker becomes the panic of every thread that uses that `Mutex`. Check whether that is intended.
- **Code that `clone()`s the value inside to hand it out.** It is a copy that exists because no reference can leave the lock. Look at what is copied and how often.
