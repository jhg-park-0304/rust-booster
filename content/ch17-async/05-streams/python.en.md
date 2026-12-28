Python's async iterators, and among them **async generators**, sit in the same place.

| | Python | Rust |
|---|---|---|
| The synchronous one | An iterator. `for x in it` | `Iterator`. `for x in iter` |
| The async one | An async iterator. `async for x in ait` | `Stream`. `while let Some(x) = s.next().await` |
| One next value | `await anext(ait)` | `s.next().await` |
| How the end is signalled | A `StopAsyncIteration` exception | `None` |
| Writing one yourself | `yield` inside an `async def` | No syntax yet. Made from an iterator or a channel |
| Filtering and collecting | `[v async for v in ait if v > 8]` | `s.filter(..).collect::<Vec<_>>().await` |
| Part of the language | Yes | `Stream` is still outside the standard library |

```python
import asyncio

async def doubled(values):
    for n in values:
        print("check", n)
        await asyncio.sleep(0)
        yield n * 2

async def main():
    stream = doubled([1, 2, 3])
    print("built")
    async for value in stream:
        print("value", value)

asyncio.run(main())
```

The output is `built`, `check 1`, `value 2`, `check 2`, `value 4`, `check 3`, `value 6`. An async generator is lazy too: nothing runs on the line that calls `doubled(..)`. A Rust stream is the same.

**The biggest difference is syntax.** Python has `async for` and Rust does not.

| Wrong code | Python | Rust |
|---|---|---|
| Going over the async one with a plain `for` | At run time, `TypeError: 'async_generator' object is not iterable` | A compile error, `E0277` |

In Rust you write `while let Some(x) = s.next().await` by hand in place of `for`. It is what `async for` was doing, spelled out: "ask for the next value, wait, leave if that was the end."

**The end is signalled differently too.** Python's `anext` raises `StopAsyncIteration` at the end and `async for` catches it for you. Rust's `next().await` returns `None`, and `while let` filters it out with a pattern. On the Rust side there is no hidden exception.

**Needing an import to use a method** is something Python does not have. A Python object carries its own methods. In Rust, `next`, `map` and `filter` are methods that a trait, `StreamExt`, puts on top of a stream, so they show only when that trait is `use`d.
