## One-line model

**`thread::spawn` runs a closure on a new thread and returns at once. The only thing that waits for that thread is `join`. When `main` ends, the other threads end with it, whatever they were doing.**

```rust
use std::thread;

let handle = thread::spawn(|| {
    println!("worker");        // runs on the new thread
});
println!("main");              // spawn does not wait; it returns at once
handle.join().unwrap();        // waits here until the worker is finished
```

## What you can rely on about order

| Code | What is guaranteed |
|---|---|
| The statements inside one thread | They run in the order written |
| A statement of main after `spawn`, and a statement of the new thread | **Nothing.** It can differ from run to run |
| The statement after `handle.join()` | It runs after all the work of that thread is done |
| The end of `main` | The process ends. Threads still running are stopped |

The code above can print `main` then `worker`, or `worker` then `main`. "It was always this order on my machine" is not a guarantee. Which thread the operating system runs first is not written in the code.

## JoinHandle

`spawn` returns a `JoinHandle<T>`. `T` is the type of the value the closure returns.

```rust
let handle = thread::spawn(|| 2 + 3);     // JoinHandle<i32>
let five = handle.join().unwrap();        // 5
```

| What you do | Result |
|---|---|
| `handle.join()` | **Stops the current thread** until the other one ends, then returns the closure's value in a `Result` |
| Drop the handle | The thread keeps running. Only the way to wait for it or get its value is gone |
| `handle.is_finished()` | Tells you whether it has ended, without waiting |

`join` takes `self`. One handle can be joined once.

## A panic inside a thread

A panic inside a thread ends **only that thread.** The panic message goes to stderr, and the other threads and `main` keep running. What tells you about it is the `Err` of `join()`.

| How the join result is handled | When the worker panicked |
|---|---|
| `handle.join().unwrap()` | main panics too. The exit code is `101` |
| `match handle.join() { ... }` | main keeps running. main decides the exit code |
| Never joined | Nobody in the program knows. Only the message on stderr is left |

## Reviewer checkpoints

- **Where is the handle from `spawn` joined?** With no join, `main` can end first and cut the work off in the middle. Tests with short work do not show it.
- **Does the order of results depend on the order the threads run in?** A `println!` inside a thread, or a push into a shared `Vec`, has no fixed order. If order matters, get the values back through `join` and use them in main in a fixed order.
- **Code that gets the order right with `thread::sleep`.** "It will be done in 100 ms" is not a guarantee. It breaks on a slow machine or a loaded CI. Replace it with `join` or a channel (16.2).
- **Code that joins right after spawning.** `thread::spawn(...).join()` inside a loop runs one thing at a time. Spawn everything first and join everything after, or nothing runs at the same time.
- **`join().unwrap()` turns a worker's panic into a panic of main.** Check whether the program may die at this point, and whether the results of the other workers should survive.
- **How many threads are made?** `spawn` makes an operating system thread. Code that makes one thread per input pays a lot of memory and switching once there are thousands of inputs. Limit the number, or use async (chapter 17).
