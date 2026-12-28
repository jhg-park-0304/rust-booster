Python has nothing that corresponds to `Send` and `Sync`. Any object can be handed to a thread, and whether that object is safe for threads is something you learn **by reading the documentation.**

| | Python | Rust |
|---|---|---|
| "May this object be handed to another thread?" | The documentation says. If it does not say, you do not know | Is the type `Send`? The compiler knows |
| "May several threads use it together?" | Does the documentation say "thread-safe"? | Is the type `Sync`? |
| When you get it wrong | Shows at run time, when the timing is right. If the library checks, an exception | Does not compile |
| A class you wrote | No mark at all | Decided automatically from the fields |

```python
import threading

class Stats:
    def __init__(self):
        self.seen = []

    def record(self, n):
        self.seen.append(n)

stats = Stats()
t = threading.Thread(target=lambda: [stats.record(n) for n in (1, 2, 3)])
t.start()
```

This code runs. Nobody checked whether `Stats` was built to be used from several threads. The last problem of this lesson is Rust code of the same structure, and that one does not compile.

**Some libraries check at run time.**

```python
import sqlite3, threading

conn = sqlite3.connect(":memory:")

def use_conn():
    conn.execute("select 1")     # ProgrammingError

threading.Thread(target=use_conn).start()
```

```text
ProgrammingError: SQLite objects created in a thread can only be used in that same thread.
```

A `sqlite3` connection has the rule "usable only in the thread that created it", and using it from another thread raises an exception **when that line runs.** In Rust's words, this connection is not `Send`. The difference is when you find out.

| | Where the rule is written | When it is broken |
|---|---|---|
| Python `sqlite3` | A run-time check the library wrote itself | An exception when that path runs |
| A Python object with no check | The documentation, or nowhere | A wrong result now and then |
| Rust | `Send`/`Sync` of the type | A compile error |

To someone coming from Python, a `Send` error looks like an obstacle at first. "It would work if I ran it, so why stop me?" The answer is the middle row of the table above. Code that uses an unchecked object from several threads behaves correctly in most runs, and so it passes its tests. Rust's error says it once, for every case, before that code is wrong now and then in production.
