## The model in one line

**There are two ways to make several things progress together. `spawn_task` hands a future to the runtime, which starts running it at once. `join` makes several futures take turns inside the current task. When the outermost future is done, any task still running is dropped where it stands.**

```rust
trpl::block_on(async {
    let handle = trpl::spawn_task(async { load("a").await });    // running from now on
    let (b, c) = trpl::join(load("b"), load("c")).await;         // both progress together, and both are waited for
    let a = handle.await.unwrap();                               // waits for the task to finish
});
```

## spawn_task and join

| | `trpl::spawn_task(fut)` | `trpl::join(a, b).await` |
|---|---|---|
| When it starts | As soon as it is called | When it is `.await`ed |
| Where it runs | A new task. It may run on another thread | Inside the current task, taking turns on one thread |
| Outside variables | Cannot be borrowed (`'static`). `async move` takes them | Can be borrowed |
| The result | `handle.await` gives `Result<T, JoinError>` | `(A, B)` |
| A panic inside | Only that task ends. `handle.await` is `Err` | The current task panics |
| Order against other work | Not fixed | Progresses in argument order, the same on every run |

Think of a task as a lightweight thread managed by the runtime. The table of 16.1 carries over almost as it is.

| Thread (16.1) | Task (17.2) |
|---|---|
| `thread::spawn(closure)` | `trpl::spawn_task(future)` |
| `handle.join()`. Blocks the thread and waits | `handle.await`. Pauses the task, and the thread does other work |
| When `main` ends, threads still running are stopped | When the future given to `block_on` is done, tasks still running are dropped |
| `thread::sleep(d)` | `trpl::sleep(d).await` |

## What "progress together" means

`.await`s written one after another run one after another (17.1). Handed to `join`, they progress together.

```rust
let a = load("a").await;                                  // 1 second
let b = load("b").await;                                  // another second: 2 in all

let (a, b) = trpl::join(load("a"), load("b")).await;      // 1 second in all
```

`join` runs the first future until it pauses, runs the second until it pauses, and comes back to the first. The places they pause are `.await`s. **They take turns on one thread: no two lines run at the same instant.** So waiting (network, timers) overlaps, and computing does not.

| Name | Takes |
|---|---|
| `trpl::join(a, b)` | Two futures |
| `trpl::join3(a, b, c)` | Three futures |
| `trpl::join!(a, b, c, ...)` | A fixed number of futures, whose types may differ |
| `trpl::join_all(futures)` | Futures whose number is known only at run time. All of one type (17.5) |

## Reviewer's checkpoints

- **Unrelated work lined up with `.await`s.** If the later work does not use the earlier result, `join` can make the waiting overlap.
- **A handle from `spawn_task` that is thrown away.** The program can end before that task does, and nobody learns of a panic inside it. The same problem as a thread without `join` in 16.1.
- **`.await` written straight after `spawn_task(...)`.** Waiting for a task the moment it is made runs things one by one. Spawn them all first, then wait for the handles.
- **One future panicking inside a `join` ends the others joined with it.** Where one failure must not kill the rest, split them into tasks or return the failure as a `Result`.
- **Code that relies on the output order of different tasks.** Different tasks may run on different threads. If order matters, receive the values with `handle.await` and write them in a fixed order.
- **What an `async move` took.** The block handed to `spawn_task` takes the variables it uses whole. Using the same variable afterwards is `E0382`.
