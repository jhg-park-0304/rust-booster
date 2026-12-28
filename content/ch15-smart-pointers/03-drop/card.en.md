## The one-line model

**The moment a value's owner goes away, Rust calls that value's `drop`. That moment can be read off the code exactly.**

```rust
struct Guard(&'static str);

impl Drop for Guard {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}
```

`drop` is not a method you call. The compiler inserts the call at every place a value goes away. A `Box` freeing the heap, a file being closed and a lock being released all work this way.

## When it is called

| Situation | When `drop` is called |
|---|---|
| `let a = ...;` `let b = ...;` | at the end of the scope, **in the reverse of the order they were made**: `b`, then `a` |
| `{ let y = ...; }` | at the end of the inner block |
| `drop(x);` | on that line |
| moved with `consume(x);` | when the receiving function ends, unless it moved the value on |
| `let _ = make();` | **right there, on that line** |
| `let _g = make();` | at the end of the scope |
| `make();` (not received) | at the end of that statement |
| `vec![a, b]` | when the `Vec` goes away, first element first |
| `let g = one(); let g = two();` | both at the end of the scope. Shadowing does not get rid of a value |

The difference between `_` and `_g` is the most frequent bug. `_` is not a variable. It is a pattern that says "I will not take this", so the value goes away on the spot. `_g` is an ordinary variable whose name starts with `_`.

## Cleaning up early

The `drop` method cannot be called directly.

```rust
c.drop();    // E0040: explicit use of destructor method
drop(c);     // OK
```

If `c.drop()` were allowed, Rust would call it once more at the end of the scope and clean the same value up twice. `drop(c)` is the function `std::mem::drop`, which is in the prelude. What it does is **take the value and do nothing.** Ownership has moved into the function, so the value is cleaned up as the function ends. `c` has been moved, so using it afterwards is `E0382`, and it cannot be cleaned up twice.

Narrowing the scope with an inner block gives the same result.

```rust
{
    let lock = Lock::acquire();
    lock.write("...");
}                       // released here
slow_report();
```

## Types you hand the cleanup to

A type that acquires something when it is made and gives it back when it goes away is often called a guard. Locks, files, connections and timers have this shape.

| Advantage | What to watch |
|---|---|
| the cleanup cannot be forgotten. It runs on an early `return` and on leaving with `?` too | the moment of cleanup is not written in the code as text |
| the order of cleanup is fixed | a guard keeps holding for as long as it is alive |

## Reviewer's checkpoints

- **`let _ = guard();`** The guard goes away on that line. If it is a timer, it stops as soon as it starts. `let _guard = guard();` is right. rustc reports this as an error only for the standard library's locks. For a guard of your own there is not even a warning.
- **Code that holds a guard longer than needed.** It does slow work with a lock held. Narrow the range with `drop(guard)` or an inner block.
- **Code that leans on the order.** Variables are cleaned up in the reverse of the order they were made. A refactoring that reorders declarations can change behaviour.
- **`drop` cannot report a failure.** Its signature is `fn drop(&mut self)`, so it cannot return a `Result`. A finishing step whose failure must be known is called separately, through a method such as `close()` or `flush()`.
- **Code that assumes `drop` always runs.** When a reference cycle keeps a value from being freed, its `drop` is not called either (15.6).
