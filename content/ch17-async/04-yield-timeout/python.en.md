The model of this lesson is **the same** as asyncio's. asyncio also moves to another coroutine only at an `await`, and code that runs with no `await` stops the whole event loop.

| | Python asyncio | Rust (`trpl`, tokio) |
|---|---|---|
| Where the turn passes | `await` | `.await` |
| Code that stops everyone | `time.sleep(1)`, a long computation, `requests.get(..)` | `thread::sleep(..)`, a long computation, `std::fs`, `std::net` |
| Handing over the turn without waiting | `await asyncio.sleep(0)` | `trpl::yield_now().await` |
| A time limit | `await asyncio.wait_for(coro, timeout=2)`, `async with asyncio.timeout(2):` | `tokio::time::timeout(d, fut).await`. In this lesson you build it |
| When the time is up | A `TimeoutError` exception | An `Err(..)` value |
| Taking blocking code outside | `await asyncio.to_thread(f)` | A separate thread (17.6) |

```python
import asyncio, time

async def a():
    print("a started")
    time.sleep(0.03)               # the whole event loop stops
    await asyncio.sleep(0)         # the turn passes here
    print("a finished")

async def b():
    print("b started")
    time.sleep(0.02)
    print("b finished")

async def main():
    await asyncio.gather(a(), b())

asyncio.run(main())
```

The output is `a started`, `b started`, `b finished`, `a finished`, in that order. Remove the `await asyncio.sleep(0)` line and `b` starts only after `a` is completely done. It is the same shape as the Rust code of this lesson.

**A timeout fails to work in the same case, too.**

```python
async def late():
    time.sleep(0.3)                # there is no await
    return "late"

result = await asyncio.wait_for(late(), timeout=0.1)     # "late" after 0.3 s. No exception
```

**What differs is how the loser ends when the time is up.**

| | Python | Rust |
|---|---|---|
| What happens to the loser | A `CancelledError` is **raised** at the `await` it was waiting on | The future is **dropped** at the `.await` it was waiting on |
| Can the loser notice | Yes. It catches it with `try`/`except`/`finally`. It can even catch and ignore it | No more of its code runs. Only the `Drop` of its local variables runs |
| Where cleanup code goes | `finally:` | A `Drop` implementation |

A Python coroutine is **told** about the cancellation through an exception. A Rust future is **thrown away** without being told. In Rust there is no way to write "code to run when cancelled" after an `.await`. If cleanup is needed, it goes in the `Drop` of the value in charge of that work.

One more thing. The event loop of asyncio is one thread. The runtime of tokio runs tasks on several threads. Even so, the futures bundled by `join` or `select` **inside one task** run one at a time, so when blocking code runs in there, everything in the bundle stands still.
