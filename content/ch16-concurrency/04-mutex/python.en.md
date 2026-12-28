Python's `threading.Lock` and Rust's `Mutex` do the same job and sit in different places. A Python lock is **next to** the data, and a Rust `Mutex` has the data **inside** it.

| | Python `threading.Lock` | Rust `Mutex<T>` |
|---|---|---|
| How lock and data are related | They are not. Which lock guards which value is a matter of comments and agreement | The type ties them. The value is inside the `Mutex` |
| Using the value without taking the lock | It runs. No warning | It does not compile |
| Releasing | The end of the `with lock:` block. With bare `acquire()`, `release()` can be forgotten | When the guard goes away. It cannot be forgotten |
| The same thread takes it again | It gets stuck. An `RLock` can be taken again | It does not return. A `Mutex` is not a lock that can be taken again |
| An exception while holding the lock | `with` releases the lock and that is all. Nothing marks the value as half changed | With a panic, the `Mutex` becomes poisoned |

**It runs even when the lock is forgotten.**

```python
import threading

lock = threading.Lock()
balance = 0

def deposit(n):
    global balance
    with lock:
        balance += n

def withdraw(n):
    global balance
    balance -= n          # forgot the lock. It runs, with no warning
```

Nothing tells you that `withdraw` is wrong, because nowhere does the code say that `balance` and `lock` have anything to do with each other. A reviewer has to find every place that uses `balance` and check them one by one. In Rust `balance` is inside a `Mutex<i64>`, so code that uses it without `lock()` does not compile. The places to check shrink from "everywhere the value is used" to "where `lock()` is called".

**When the same thread takes it again.**

```python
lock.acquire()
print(lock.acquire(blocking=False))    # False: it is already taken
```

A Python `Lock` cannot be taken twice by the same thread either. Called without `blocking=False`, it would be stuck forever. In this it is like Rust's `Mutex`. In Python this problem is often avoided with an `RLock`, and Rust's `Mutex` has no such behavior. The answer is to keep the stretch that holds a guard short.

**A failure while holding the lock.** When an exception is raised inside Python's `with lock:`, the lock is released and the exception goes up. Even if the value was left half changed in there, the next thread uses it knowing nothing. Rust leaves a mark in that situation, the poison, and the next `lock()` reports it as an `Err`.
