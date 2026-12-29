## The one-line model

**Write the calling code first in the shape you want, have the signatures promise that shape, and then fill in the bodies. The compiler checks the shape; it does not check that the work really runs.**

```rust
// first write the shape you want
let pool = ThreadPool::new(4);
pool.execute(|| handle_connection(stream));
```

```rust
// the signatures come out of that shape
impl ThreadPool {
    /// Creates a pool of `size` threads.
    ///
    /// # Panics
    ///
    /// Panics if `size` is zero.
    pub fn new(size: usize) -> ThreadPool { /* ... */ }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    { /* ... */ }
}
```

The Book calls this compiler-driven development. Use a type that does not exist, read the error, fill in the one thing the error names, and repeat. The order is: no such type (`E0433`), no `new` (`E0599`), no `execute` (`E0599`).

## The three bounds of execute

It does something similar to the function that makes threads, so its bounds are decided by looking at the signature of `thread::spawn`.

| Bound | Why it is needed | If left out or changed |
|---|---|---|
| `FnOnce()` | A job is run once. Closures that consume values are accepted too | With `Fn()`, a closure that gives `stream` away is refused (`E0507`) |
| `Send` | It is moved to another thread | `E0277` where it is sent to the thread |
| `'static` | It is unknown when the thread will run it and when it will finish | `E0310` when it is given to `thread::spawn` |

That it is `&self` is a decision as well. With `&mut self`, several threads could not share the pool and put work into it.

## The size: what the type keeps out and what it does not

| | -1 | 0 | 1,000,000 |
|---|---|---|---|
| `usize` | kept out | let through | let through |
| `usize` + `assert!(size > 0)` | kept out | panic | let through |
| `NonZeroUsize` | kept out | kept out | let through |
| `build` + `Result` | kept out | `Err` | `Err`, if a limit is set |

If `new` can panic, write a `# Panics` in the documentation. It is information that does not appear in the signature. If the size is a constant written in the code, `new` fits; if it comes from outside, `build` does.

## A thread cannot be kept for later

`thread::spawn` runs the closure as soon as it gets it, and when the closure ends the thread ends too. What is stored is not a thread but a `JoinHandle<()>`.

```rust
struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

pub struct ThreadPool {
    workers: Vec<Worker>,
}
```

So "make it now, give it work later" is something to build ourselves. Keeping the thread from ending and having it wait for the next job is the subject of the next lesson. `Worker` is the name given to that notion, and since users of the pool have no need to know it, it is not `pub`.

## What it means that it compiles

Everything compiles even if the body of `execute` is empty. The same goes if it only stores the work.

| Checked | Not checked |
|---|---|
| Names, arguments and return types are right | whether the job given is run |
| The values handed over are safe to go to a thread | whether a thread was really made |
| Nothing borrowed disappears first | how many are done at the same time |

The right-hand column is the job of tests and reviews.

## Reviewer's checkpoints

- **Is a bound stronger than what the body uses?** See whether it asks for `Fn` while calling once, or for a `Clone` or `Sync` it does not use.
- **Is there a `# Panics`?** If an `assert!`, an `unwrap()` or an index depends on the caller's value, it has to be written.
- **Do the signature and the body say the same thing?** See whether it returns a `Result` and panics, or is called `execute` and does not execute.
- **Does it resemble what already exists?** If it differs from a standard library signature that does a similar thing, there should be a reason.
- **Does a number from outside go into `Vec::with_capacity(size)`?** A large number asks for that much memory at once.
