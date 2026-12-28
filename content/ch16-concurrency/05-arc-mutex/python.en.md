In Python every object is managed by a reference count, and every thread can reach every object. So there is **never anything to write** that corresponds to `Arc`. Rust makes you write both of those facts in the type.

| | Python | Rust |
|---|---|---|
| Several threads use one object together | Nothing has to be written. Reaching the name is enough | Wrap it in `Arc<T>` and `Arc::clone` per thread |
| A thread changes that object | It just changes it. The lock is a convention | Does not compile without a `Mutex<T>` |
| The fact that "several threads change this value" | You know after reading all the code | Written in the type `Arc<Mutex<T>>` |
| Sharing that only reads | No distinction | `Arc<T>`. Code that changes it does not compile |

```python
import threading

lock = threading.Lock()
hits = {}

def record(word):
    with lock:
        hits[word] = len(word)

threads = [threading.Thread(target=record, args=(w,)) for w in ["apple", "kiwi", "banana"]]
```

That `hits` is used from three threads is something you learn by reading the body of `record`. The type of `hits` is just `dict`. In Rust code doing the same job, the type of that value is `Arc<Mutex<HashMap<&str, usize>>>`. The type got longer, and that length carries information. From the type of a function's parameter alone you can tell "this value is shared with other threads, and it changes".

**`counter += 1` is not one step.**

```python
counter += 1     # read (LOAD), add (BINARY_OP), write back (STORE)
```

If another thread gets in between the read and the write, one of the additions can be lost. Python does not prevent this, so you have to take a lock yourself, and it runs if you forget. In Rust, code that does `+= 1` on an `Arc<u32>` does not compile. It has to go through the guard of a `Mutex` or use `fetch_add` on an atomic, and both make the read and the write one unit.

**Deadlock is the same in both languages.**

```python
with lock:
    t = threading.Thread(target=work)   # work takes the lock too
    t.start()
    t.join()                            # does not return
```

Waiting, while holding a lock, for a thread that needs that lock gets stuck in Python too. Rust's types do not catch this kind of mistake either. What Rust rules out goes as far as "using the value without the lock", and "what is waited for while holding the lock" still has to be read by a person.
