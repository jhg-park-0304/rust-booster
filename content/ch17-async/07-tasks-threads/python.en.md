Python has threads and asyncio side by side too, and the rules for mixing them are similar. Two things differ: **the GIL**, and **when things are checked.**

| | Python | Rust |
|---|---|---|
| I/O-bound | asyncio | async |
| CPU-bound | Threads do not make it faster (the GIL). Use processes | Threads make it faster |
| Taking blocking code out of async | `await asyncio.to_thread(f, x)` | `thread::spawn` + a channel, `spawn_blocking` |
| Sending a value from a thread to the async side | `loop.call_soon_threadsafe(q.put_nowait, x)` | `tx.send(x)` |
| Running a coroutine from synchronous code | `asyncio.run(coro)` | `trpl::block_on(fut)` |
| Calling that inside async | `RuntimeError` | A panic |
| Checking that something may cross threads | None | At compile time, with `Send` |

**The mistake of starting a runtime again inside async is caught the same way in both languages: at run time.**

```python
import asyncio

async def fetch_port():
    await asyncio.sleep(0.01)
    return 8080

def port_blocking():
    return asyncio.run(fetch_port())

async def main():
    port_blocking()        # RuntimeError: asyncio.run() cannot be called from a running event loop

asyncio.run(main())
```

In Rust the same place gives a panic, `Cannot start a runtime from within a runtime`. The fix is the same too: inside async, wait with `await fetch_port()`, `fetch_port().await`.

**Sending a value from a thread to the async side is done differently.** `asyncio.Queue` is not thread-safe. Another thread must not call `q.put_nowait(x)` directly: it has to go through the event loop.

```python
loop = asyncio.get_running_loop()
queue = asyncio.Queue()

def worker():                                              # runs on another thread
    for frame in range(1, 4):
        loop.call_soon_threadsafe(queue.put_nowait, encode(frame))
    loop.call_soon_threadsafe(queue.put_nowait, None)      # the value that marks the end
```

Python does not stop you from calling it directly. It only becomes a bug where values sometimes arrive late. With Rust's `trpl::channel`, `Sender` is `Send` and `send` is an ordinary function, so a thread calls `tx.send(x)` as it is. Trying to hand over something that must not cross (an `Rc`, say) does not compile.

**The answer for CPU-bound work differs.** Putting heavy computation in `asyncio.to_thread` in Python frees the event loop, and the computation gets no faster: because of the GIL, Python code runs on one thread at a time. That is why work is split over processes with `ProcessPoolExecutor`. Rust has no GIL, so several threads really compute on several cores at once. The rule of the Book, "CPU-bound means threads", holds as it stands.
