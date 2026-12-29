In Python `with` does the same thing.

```python
from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=4) as pool:
    for request in requests:
        pool.submit(handle, request)
# here all the work is finished
```

| | Python | Rust, this lesson's `ThreadPool` |
|---|---|---|
| Ending | the end of `with`, or `pool.shutdown()` | the end of the scope, or `drop(pool)` |
| New work | `submit` raises `RuntimeError` | The name of a dropped pool cannot be used. A compile error |
| Work left | all of it is done | all of it is done |
| Throwing away the work left | `shutdown(cancel_futures=True)` | has to be written by hand |
| A failed job | goes into the `Future`. Seen when `result()` is called | the worker panics and `join()` gives `Err` |

**The default at the end of `main` is the opposite.** This is why the first problem of this lesson surprises Python developers.

| A thread still running when `main` has ended | |
|---|---|
| Python `Thread(...)` | the interpreter **waits for it** before ending |
| Python `Thread(..., daemon=True)` | vanishes where it stands |
| Rust `thread::spawn` | vanishes where it stands. It is as if `daemon=True` always |

A `ThreadPoolExecutor` made without `with` also does all the work left when the interpreter ends. In Rust nobody waits unless you write the line that waits.

**When the cleaning up code is called.** When `__del__` is called is not settled, so Python uses `with`. That `Drop` is called at the end of the scope is settled, so there is no separate syntax that corresponds to `with`. On the other hand `with` can raise an exception in `__exit__`, and `Drop` cannot return a failure.

**Where a failure comes to light.** When a job raises an exception in Python's pool, `with` ends quietly. Without calling `future.result()` you do not even learn that there was a failure. In this lesson's pool the worker's `join()` returns an `Err`, so it comes to light at the end unless you throw it away.
