The two tools of `asyncio` pair up exactly.

| | Python | Rust |
|---|---|---|
| Progress together inside the current task | `await asyncio.gather(a(), b())` | `trpl::join(a(), b()).await` |
| Split off as a new task | `asyncio.create_task(a())` | `trpl::spawn_task(a())` |
| Waiting for a task | `await task` | `handle.await` |
| Tasks left when the outside ends | `asyncio.run` cancels them | The runtime drops them |
| A failure inside a task | The exception is raised again at `await task` | `handle.await` returns `Err(JoinError)` |
| The thread it runs on | The one thread of the event loop | One of the runtime's several threads |

**Waiting in turn and waiting together.**

```python
import asyncio, time

async def fetch_price(item):
    await asyncio.sleep(0.2)
    return len(item) * 100

async def main():
    started = time.monotonic()
    a = await fetch_price("pen")
    b = await fetch_price("notebook")
    print(round(time.monotonic() - started, 1))      # 0.4

    started = time.monotonic()
    a, b = await asyncio.gather(fetch_price("pen"), fetch_price("notebook"))
    print(round(time.monotonic() - started, 1))      # 0.2

asyncio.run(main())
```

The numbers are the same in Rust: 0.4 seconds with `.await`s one after another, 0.2 with `join`.

**The difference is threads.** All tasks of `asyncio` run on one thread, so sharing a value between tasks rarely makes you think about locks. tokio's default runtime may run a task made with `spawn_task` on another thread. Two things follow.

- A future handed to `spawn_task` has to be `'static` and `Send`. It cannot be handed over while borrowing a local variable, or while holding an `Rc` (17.6).
- The order of output written by different tasks is not fixed.

`join` has no such limits. It runs inside the current task, so it can borrow local variables, and it progresses in the same order on every run. `join` is the closest thing to Python's `gather`.

**How a failure travels differs a little too.** An exception inside Python's `gather` comes out of `await gather(...)`. A panic inside Rust's `join` panics the whole current task. Usually the futures return a `Result` instead of panicking, and you look at each `Result` in the tuple that `join` returns.
