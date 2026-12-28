## The model in one line

**A stream is the async version of an iterator. Asked for the next value, it does not hand over an `Option` at once: it hands over "a future that will give an `Option`". That is why `next()` is followed by `.await`.**

```rust
use trpl::StreamExt;

let mut stream = trpl::stream_from_iter([1, 2, 3]);

while let Some(value) = stream.next().await {     // waits until the next value comes
    println!("{value}");
}
```

## Side by side with Iterator

| | `Iterator` (13.2) | `Stream` |
|---|---|---|
| The next value | `iter.next()` | `stream.next().await` |
| What it returns | `Option<T>` | `Option<T>` |
| Between one value and the next | No waiting | It can wait. Other futures run meanwhile |
| Going to the end | `for x in iter` | `while let Some(x) = stream.next().await` |
| Adapters | `map`, `filter`, `take` ... | The same names, in `StreamExt` |
| Collecting | `.collect()` | `.collect().await` |
| Lazy | Yes | Yes. It works only when `next` is called |
| Standard library | Included | Not yet. Crates such as `futures` and `tokio_stream` define it |

The `rx.recv().await` of 17.2 already had the shape of a stream: values come one at a time over time, and when no more will come it is `None`.

## Where streams are made

| How it is made | Where the values come from | When it ends |
|---|---|---|
| `trpl::stream_from_iter(iter)` | An iterator | When the iterator ends |
| `ReceiverStream::new(rx)` | A channel | When every `Sender` is dropped |
| `IntervalStream::new(trpl::interval(d))` | A timer, once every `d` | **It does not end** |

In a real project, chunks coming in over the network, WebSocket messages, the lines of a file and user input events arrive as streams.

## StreamExt has to be in scope

```text
error[E0599]: no method named `next` found for struct `tokio_stream::iter::Iter<I>` in the current scope
  = help: items from traits can only be used if the trait is in scope
```

| Trait | What it has |
|---|---|
| `Stream` | One low-level method (`poll_next`). See 17.5 |
| `StreamExt` | `next`, `map`, `filter`, `take`, `collect` ... every method people use |

`next` is a method of `StreamExt`, not of `Stream`. A method of a trait can be called only when that trait is in scope (10.2), so `use trpl::StreamExt;` is needed. The `Ext` at the end of the name is short for extension, a convention for a trait that puts convenience methods on top of another trait.

## for cannot be used

```rust
for value in stream { ... }       // E0277: `...` is not an iterator
```

`for` goes over an `Iterator` only. Rust has no `async for`. A stream is gone over with `while let Some(x) = stream.next().await`. `next` takes `&mut self`, so the stream variable has to be `let mut`.

## The reviewer's checkpoints

- **An `E0599` saying there is no `next`.** The stream type is not wrong: `use ...::StreamExt;` is missing.
- **Is there an `.await` on `stream.next()`.** Without it the `Some(..)` pattern does not fit, which is `E0308`.
- **Does this stream end.** An interval, a channel that is never closed and an open connection do not end. The `while let` holds up the code after it for ever. Look for a `take(n)` or a timeout.
- **`collect().await`.** On a stream that does not end it never returns, and on a big stream it puts everything in memory. If the stream is there to process things one at a time, do not collect.
- **Adapters are lazy.** A stream that only has `filter` and `map` attached does nothing. Somebody has to `next().await` it.
