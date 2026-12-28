Python has the same layer. An object that can be awaited is an object with an `__await__` method, and the event loop moves it forward a little at a time.

| | Python | Rust |
|---|---|---|
| The promise of being awaitable | `__await__` (returns a generator) | `poll` of the `Future` trait |
| "Not yet" | The generator `yield`s | Returns `Poll::Pending` |
| "Done" | The generator does `return value` | Returns `Poll::Ready(value)` |
| Asking to be called again | The event loop calls again by itself | **The waker has to be called.** Without it there is no second poll |
| The promise of an async iterator | `__aiter__`, `__anext__` | `poll_next` of the `Stream` trait |
| How the end is signalled | `raise StopAsyncIteration` | `Poll::Ready(None)` |

```python
import asyncio

class Countdown:
    def __init__(self, n):
        self.n = n

    def __await__(self):
        while self.n > 0:
            print("poll:", self.n, "left")
            self.n -= 1
            yield                      # hands the turn back to the event loop
        print("poll: ready")
        return "liftoff"

async def main():
    print("before")
    print(await Countdown(2))

asyncio.run(main())
```

The output is `before`, `poll: 2 left`, `poll: 1 left`, `poll: ready`, `liftoff`: the same output as the first problem of this lesson. asyncio takes a `yield` with no value as "call me again soon", so nothing has to be woken. In Rust that one line (`cx.waker().wake_by_ref()`) has to be written by hand.

**Python has nothing that corresponds to `Pin`,** because it has no need for it.

| | Python | Rust |
|---|---|---|
| Where a coroutine sits | Always the heap. An object does not change its place | The stack by default. It is a value, so it can be moved |
| The types of different coroutines | All `coroutine` | A different type and a different size for each async block |
| Putting them in one list | `[first(), second()]` as it is | `Vec<Pin<Box<dyn Future<Output = T>>>>` |
| Is there an allocation each time one is made | Yes | No. Only when `Box::pin` is used |

`[first(), second()]` just works in Python because coroutines are all objects on the heap and types are checked at run time. Rust makes a future **an ordinary value of a known size.** Thanks to that, making a future takes no heap allocation. The price is that putting different futures in one collection means writing out "put it on the heap (`Box`) and promise not to move it (`Pin`)".

`Pin<Box<dyn Future>>` is the shape nearest to a Python coroutine object: on the heap, not changing its place, with its concrete type hidden. In Python that is the default. In Rust it is done only where needed.
