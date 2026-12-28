## The model in one line

**The operating system runs threads, the runtime runs tasks, and futures run inside a task. Give work that is heavy on computation to a thread and work that is mostly waiting to async. It is usual to mix the two, not to pick one.**

```rust
let (tx, mut rx) = trpl::channel();

thread::spawn(move || {                       // heavy work on a thread
    for frame in 1..=3 {
        tx.send(encode(frame)).unwrap();      // send is not async: a thread just calls it
    }
});

trpl::block_on(async {                        // waiting work in async
    while let Some(done) = rx.recv().await {
        println!("{done}");
    }
});
```

## The three units

| | Thread | Task | Future |
|---|---|---|---|
| How it is made | `thread::spawn(closure)` | `trpl::spawn_task(future)` | `async { }`, calling an async fn |
| Who runs it | The operating system | The runtime | The task that awaits or joins it |
| When turns change | At any moment | At an `.await` | At an `.await` |
| The cost of one | Large. It has its own stack | Small | The smallest. It is one value |
| Tens of thousands at once | Hard | Fine | Fine |
| When blocking code runs inside | Only that thread stops | It holds one worker thread of the runtime | Every future of the same task stops |
| The conditions on what is handed over | `Send + 'static` | `Send + 'static` | None |

The runtime itself is made of several threads. Tasks run on those worker threads and can be moved to another thread as they pass an `.await`. That is why a future handed to `spawn_task` has to be `Send`. Futures bundled with `join` and `select` stay inside one task, so there is no such condition on them.

## Which to use

| The nature of the work | Examples | The right tool |
|---|---|---|
| CPU-bound: computation takes the time | Encoding, compression, hashing, processing big data | A thread |
| I/O-bound: waiting takes the time | Network requests, receiving messages, timers | Async |
| Both | Compute, then report the result | Compute on a thread and send through an async channel |

## Ways to connect the two worlds

| Direction | Way |
|---|---|
| Sending a value from a thread to the async side | `tx.send(v)` of `trpl::channel`. It is not async, so it can be called anywhere |
| Handing blocking work over from async | `thread::spawn` + a channel. tokio also has `tokio::task::spawn_blocking(..).await` |
| Running one future to its end from synchronous code | `trpl::block_on(fut)` |
| Waiting for a future in async code | `.await`. **Calling `block_on` panics** |

## A future that is not Send

```text
error: future cannot be sent between threads safely
note: future is not `Send` as this value is used across an await
```

While paused at an `.await`, a future holds every local variable that is still alive. If even one of them is not `Send`, the whole future is not `Send`.

| A value held across an `.await` | In `spawn_task` | How to fix it |
|---|---|---|
| `Rc<T>` | Refused | `Arc<T>` |
| `std::sync::MutexGuard` | Refused | Drop the guard before the `.await` |
| `Arc<T>`, `String`, `Vec<T>` | Fine | |
| An `Rc<T>` whose scope ended before the `.await` | Fine | |

This error has no number such as `E0277`. Its note points exactly at the value in question and at the `.await` line.

## The reviewer's checkpoints

- **Heavy computation inside async.** Sprinkling yields is a stopgap. Move it to a thread and receive the result through a channel or a handle.
- **Blocking code moved into `spawn_task`.** The caller is set free, but one worker of the runtime is held. There are only as many workers as CPU cores.
- **A synchronous helper called inside async.** If there is a `block_on` in it, it panics at run time. The compiler says nothing.
- **`future cannot be sent between threads safely`.** Look at the value the note points at. Can it be let go before the `.await`, or changed to a type that is `Send`.
- **A `Sender` held by a thread.** The channel closes only when the thread ends. If the thread runs a loop that does not end, the receiving side does not end either.
- **Is async really needed.** A program that is mostly computation and has nothing to wait for is simpler with threads or ordinary synchronous code.
