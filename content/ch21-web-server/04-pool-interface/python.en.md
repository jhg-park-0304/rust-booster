`concurrent.futures.ThreadPoolExecutor` does the same job as what this lesson designs.

| | Python | Rust |
|---|---|---|
| Making one | `ThreadPoolExecutor(max_workers=4)` | `ThreadPool::new(4)` |
| Putting in work | `pool.submit(handle, conn)` | `pool.execute(move \|\| handle(conn))` |
| When the size is 0 | `ValueError: max_workers must be greater than 0` | the panic of `assert!`, or an `Err` |
| What a job can be | any callable | `FnOnce() + Send + 'static` |
| The result of a job | returns a `Future` | the `execute` of this chapter returns nothing |

**The signatures say different amounts.** All that can be learned from Python's `submit(fn, /, *args, **kwargs)` is "it takes something callable". How many times it is called, whether on another thread, and whether it may use local variables is in the documentation. In Rust all three are written in the bounds, and code that breaks them does not compile.

**The trap of "called later" exists in Python too.**

```python
for conn in connections:
    pool.submit(lambda: handle(conn))   # they may all see the last conn
```

The `lambda` remembers the **name** `conn`, so it sees the value at the time it runs. If the loop runs ahead, several jobs handle the same connection. It has to be written `pool.submit(handle, conn)` for the value of that moment to go in. A Rust closure either takes the value or borrows it, and the `'static` bound rules out borrowing. The same mistake cannot be written.

**Exceptions and `Result`.** By convention a Python constructor raises `ValueError`, and the caller can catch it with `try`. A Rust panic is not there to be caught. If it is a failure the caller can deal with, make it a `build` that returns a `Result` from the start. What one exception did in Python is split in two in Rust, by "is it a bug, or an input that can happen?"
