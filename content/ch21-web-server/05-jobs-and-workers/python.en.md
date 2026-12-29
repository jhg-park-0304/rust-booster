Written by hand in Python, `queue.Queue` does the work of the `Arc`, the `Mutex` and the channel all in one.

```python
import queue, threading

jobs = queue.Queue()

def worker():
    while True:
        job = jobs.get()       # waits until a job comes. The lock is taken and released inside get
        job()

for _ in range(4):
    threading.Thread(target=worker, daemon=True).start()

jobs.put(lambda: print("request handled"))
```

| | Python `queue.Queue` | Rust `mpsc` |
|---|---|---|
| Several receiving sides | works | does not. Build it with `Arc<Mutex<Receiver>>` |
| Sharing with other threads | reaching the name is enough | `Arc::clone` |
| What it can hold | anything, mixed | one type. `Box<dyn ...>` for a mixture |
| Limit | `Queue(maxsize=100)` | `sync_channel(100)` |
| Closing | `shutdown()` since 3.13. Before that, send a signal value such as `None` | closes when every `Sender` has been dropped |

**The bug of working with the lock held seldom comes up in Python.** When `get()` has returned, the lock is released too. If you write `with lock:` yourself, the indentation shows how far the lock reaches. A guard in Rust is a **value,** and when it is an unnamed temporary, its reach cannot be seen. That is why one line of `while let` becomes a problem.

**When a job fails.** In the Python worker above, too, if `job()` raises an exception it leaves the `while` loop and the thread ends. Workers disappear one by one, just as in Rust. `ThreadPoolExecutor` catches it with `except BaseException` and puts it in the `Future`. Rust's `catch_unwind` corresponds to that spot.

| | A worker made by hand | A pool brought in |
|---|---|---|
| Python | needs `try: job() except Exception:` | `ThreadPoolExecutor` does it |
| Rust | needs `catch_unwind` | crates such as `rayon` and `threadpool` do it |

**The type of a job.** Anything goes into a Python queue, and the mistake of putting in something that cannot be called shows when a worker takes it out. `Box<dyn FnOnce() + Send>` checks "it can be called and it can be sent" where it is put in.
