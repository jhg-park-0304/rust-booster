If you have used `asyncio`, this will look familiar. The names line up almost one to one.

| | Python | Rust |
|---|---|---|
| Calling an async function | Gives a coroutine object. The body does not run | Gives a future. The body does not run |
| Waiting | `await coro` (written before) | `fut.await` (written after) |
| Running at the outermost level | `asyncio.run(main())` | `trpl::block_on(...)`, or `#[tokio::main]` |
| The runtime | The event loop of the standard library | None. You pick a crate (tokio is the most common) |
| Dropped without `await` | A `RuntimeWarning` when it runs | A warning when it compiles |
| `await` inside a sync function | `SyntaxError` | `E0728` |

**Both are lazy.**

```python
import asyncio

async def greet(name):
    print("greeting", name)
    return f"hello, {name}"

async def main():
    coro = greet("ferris")
    print("made the coroutine")
    print(await coro)

asyncio.run(main())
# made the coroutine
# greeting ferris
# hello, ferris
```

Rust code of the same shape prints in the same order. The warm-up of this lesson is that code.

**When the `await` is left out.** Python tells you while the program runs.

```python
greet("nobody")      # RuntimeWarning: coroutine 'greet' was never awaited
```

Rust has two cases. Where the value is used, the types do not fit and it does not compile (`expected u32, found future`). Where the value is not used, there is a warning at compile time. Either way you learn of it earlier than in Python.

**The biggest difference is the runtime.** Python's event loop runs on one thread. tokio's default runtime runs tasks on several threads. That is why `Send` from chapter 16 comes back in async Rust (17.6). The counterpart of `asyncio.create_task` is `trpl::spawn_task`, covered in 17.2.
