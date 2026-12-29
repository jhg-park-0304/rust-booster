Python's standard library has the three structures of this lesson as they are.

| Structure | Python | Rust |
|---|---|---|
| One at a time | `HTTPServer` | `for stream in listener.incoming()` |
| A thread per request | `ThreadingHTTPServer` | `thread::spawn` |
| A thread pool | `ThreadPoolExecutor(max_workers=4)` | Not in the standard library. We build one in this chapter. In practice, a crate |
| async | `asyncio`, uvicorn | tokio, axum |

```python
from concurrent.futures import ThreadPoolExecutor

pool = ThreadPoolExecutor(max_workers=4)
while True:
    conn, _ = server.accept()
    pool.submit(handle_connection, conn)
```

**`python -m http.server` makes a thread per request.** Built by hand with `HTTPServer`, requests are handled one at a time, so the same handler behaves differently when a slow request comes.

**What the GIL changes.** Four Python threads wait at the same time, but compute only one at a time (in ordinary CPython). So for work that uses the CPU, a `ProcessPoolExecutor` or several worker processes are used. Four Rust threads compute at the same time too. There is no need to split into processes, and instead the size of the pool is matched to the number of CPU cores (`std::thread::available_parallelism()`).

**When one thread fails.**

| | Python | Rust |
|---|---|---|
| An exception, a panic, in a thread you made | writes a message, and only that thread ends | the same |
| In work given to a pool | It is kept inside the `Future`. Unless `result()` is called, **there is no message at all.** The thread survives | depends on how the pool was made |

"The thread survives" in the last row is something `ThreadPoolExecutor` does for you. In a pool of our own making that is our job as well, and this chapter shows what happens when it is left out.
