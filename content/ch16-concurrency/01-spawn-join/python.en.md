It looks like Python's `threading`, but three defaults are the other way round.

| | Python | Rust |
|---|---|---|
| Making a thread | `threading.Thread(target=f).start()` | `thread::spawn(\|\| ...)` |
| When main ends | It **waits** for every thread that is not a daemon | It does not wait. You have to `join` |
| Getting a result | `join()` returns `None`. Values come out through a shared variable or a `Queue` | `join()` returns the closure's value |
| A failure inside a thread | A traceback goes to stderr, and `join()` returns as if nothing happened | `join()` returns an `Err` |
| Running at the same time | Because of the GIL, only one thread runs Python code at a time | Threads really run at the same time on several cores |

**When main ends.**

```python
import threading, time

def work():
    time.sleep(0.5)
    print("worker done")

threading.Thread(target=work).start()
print("main done")
# main done
# worker done      <- the process waited for the worker
```

A Rust program of the same shape prints only `main done` and ends. A Rust thread behaves like a Python thread made with `daemon=True`. This `join` is the first thing people coming from Python miss.

**A failure inside a thread.**

```python
def bad():
    raise ValueError("bad input")

t = threading.Thread(target=bad)
t.start()
print("join returns", t.join())    # join returns None
print("main continues")
```

In Python the traceback is printed to stderr and that is all: the caller of `join()` cannot tell that it failed. Rust's `join()` returns a `Result`, so the failure arrives as a value. If that `Result` is thrown away unused, the compiler warns. To ignore it you have to say so, as in `let _ = handle.join();`.

**Running at the same time.** In the usual build of CPython, the GIL means more threads do not make a computation faster, and threads are used mostly to wait for I/O. Rust threads really run at the same time, so computations do get faster, and "two threads touch the same value at once" becomes a real problem. The rest of this chapter is about how Rust rules that problem out at compile time.
