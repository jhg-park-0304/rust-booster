## The model in one line

**A runtime can move to another future only at an `.await`. The code between one `.await` and the next is ordinary synchronous code, and while it runs, every other future bundled with it stands still.**

```rust
let a = async {
    slow_work();                      // nobody can cut in here
    trpl::yield_now().await;          // only here does another future get a turn
    slow_work();
};
```

## Code that hands over the turn, and code that does not

| Code | Does another future get a turn |
|---|---|
| `trpl::sleep(d).await` | Yes, until the time is up |
| `rx.recv().await` | Yes, while there is no message to receive |
| `trpl::yield_now().await` | Yes, and this future gets its turn back right away |
| `thread::sleep(d)` | **No.** The whole thread stops |
| A long computation, a loop with no `.await` | **No** |
| Blocking I/O from `std::fs`, `std::net` | **No** |

When one future runs for long with no `.await` and the other futures cannot progress, that is called **starvation.**

## Cooperative multitasking

| | Threads (chapter 16) | Futures (chapter 17) |
|---|---|---|
| Who switches turns | The operating system. It cuts in at any moment | The code itself. It hands over only at an `.await` |
| One long-running piece of code | Cannot hold up other threads | Holds up every future bundled with it |
| Responsibility | None | **Each future is responsible for not holding on too long** |

## yield_now

```rust
for chunk in chunks {
    process(chunk);                   // synchronous code
    trpl::yield_now().await;          // hand over the turn between chunks
}
```

`trpl::sleep(1ms).await` also hands over the turn, but it rests for at least 1 ms each time with no reason to wait. `yield_now` hands over the turn without waiting.

It is not free. Cutting a computation into small pieces and sprinkling yields over it can make the computation itself slower. Really heavy computation belongs on a separate thread, which is the subject of 17.6.

## Building a timeout out of futures

```rust
use trpl::Either;

async fn timeout<F: Future>(
    future_to_try: F,
    max_time: Duration,
) -> Result<F::Output, Duration> {
    match trpl::select(future_to_try, trpl::sleep(max_time)).await {
        Either::Left(output) => Ok(output),       // the future finished first
        Either::Right(_) => Err(max_time),        // the timer finished first
    }
}
```

| Part | Meaning |
|---|---|
| `F: Future` | Takes any future |
| `F::Output` | The type of the value that future produces when it finishes. Not the same as `F` |
| `trpl::select(a, b)` | Races the two. Whichever finishes first gives `Left(a's value)` or `Right(b's value)` |
| Argument order | `select` always polls its first argument first. Put the future to try in front |
| The loser | **It is dropped.** It ends right at the `.await` it was waiting on, and the code after that does not run |

In a real project you do not build this yourself: you use `tokio::time::timeout(duration, future).await`. The principle is the same.

## A timeout, too, is heard only at an await point

A timeout works only if the timer future gets a chance to be polled. If the wrapped future is running with no `.await`, the timer is not polled. Time passes and nothing happens.

## The reviewer's checkpoints

- **`thread::sleep`, `std::fs`, `std::net`, a long loop inside async.** While that line runs, everything in the same task stands still. Where an async version exists (`trpl::sleep`, `trpl::read_to_string`), use it.
- **Is there an `.await` inside a loop that keeps checking a state.** A `while !ready() { thread::sleep(..) }` is not cut off even when wrapped in a timeout.
- **Does the future wrapped in a timeout really await.** If it does not, the timeout is decoration.
- **A future that loses to a timeout is thrown away at an `.await`.** Check that it is all right for it to be cut off halfway through writing a file, or after one of two steps.
- **The argument order of `select`.** The one written first is polled first.
- **Code with a yield on every line.** Ask whether it was measured. For heavy computation, a thread is the right tool.
