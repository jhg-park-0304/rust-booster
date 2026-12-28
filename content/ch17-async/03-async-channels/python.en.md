`asyncio.Queue` sits in the same place. The biggest difference is **how "that was all" is signalled.**

| | Python `asyncio.Queue` | Rust `trpl::channel` |
|---|---|---|
| The two ends | One queue object used by both sides | Split into a `Sender` and a `Receiver` |
| Sending | `await q.put(x)`, or `q.put_nowait(x)` | `tx.send(x)` |
| Receiving | `await q.get()` | `rx.recv().await` |
| Knowing nothing more will come | An agreed value (`None`, say) is put in | `recv` returns `None` once every `Sender` is gone |
| A size limit | With `Queue(maxsize=n)`, `put` waits | With tokio's `mpsc::channel(n)`, `send().await` waits |

**A value that marks the end.** In Python the sending side announces the end itself.

```python
import asyncio

async def producer(q):
    for word in ["one", "two", "three"]:
        await q.put(word)
    await q.put(None)              # the agreed value that marks the end

async def consumer(q):
    while (word := await q.get()) is not None:
        print("received", word)

async def main():
    q = asyncio.Queue()
    await asyncio.gather(producer(q), consumer(q))

asyncio.run(main())
```

Leave out `q.put(None)` and `consumer` waits in `q.get()` for ever. Up to Python 3.12, `asyncio.Queue` has no "close".

In Rust the end is signalled by **ownership.** When every sender is gone the channel closes, and the receiving loop ends by itself. No value has to be agreed on, and it cannot be handled as data by mistake.

So the mistakes take different shapes.

| | The mistake that makes a program never end |
|---|---|
| Python | The end marker was not put in. There were several senders and it was put in once |
| Rust | One `Sender` is alive somewhere. An `async` got no `move` |

In both languages, **the code inside one coroutine or one async block runs in order.** A function that puts everything in and then takes it out takes nothing out while it is putting in. To make the two progress together, split them with `gather` or `create_task` in Python, and with `join` or `spawn_task` in Rust.
