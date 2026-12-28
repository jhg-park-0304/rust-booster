## The model in one line

**An async channel closes by the same rule as the channel of 16.2: `recv` returns `None` only when every `Sender` is gone. What changed is how waiting works. `rx.recv().await` pauses the current future, not a thread. And the code inside one async block runs only in the order it is written.**

```rust
let (tx, mut rx) = trpl::channel();

let sender = async move {                         // move: takes tx
    tx.send("hello").unwrap();
};                                                // tx is dropped when the block ends
let receiver = async {
    while let Some(text) = rx.recv().await {      // waits while a Sender is left
        println!("{text}");
    }
};
trpl::join(sender, receiver).await;
```

## Side by side with 16.2

| | `std::sync::mpsc` (16.2) | `trpl::channel` (17.2) |
|---|---|---|
| Making one | `let (tx, rx) = mpsc::channel();` | `let (tx, mut rx) = trpl::channel();` |
| Sending | `tx.send(v)`. Returns a `Result` | The same. There is no `.await` |
| Receiving | `rx.recv()`. **Blocks the thread.** A `Result` | `rx.recv().await`. **Pauses the future.** An `Option` |
| Receiving to the end | `for v in rx` | `while let Some(v) = rx.recv().await` |
| When it closes | When every `Sender` has been dropped | The same |
| `send` after the receiver is gone | `Err` | `Err` |

## One block runs in the order written

```rust
for word in words {
    tx.send(word).unwrap();
    trpl::sleep(Duration::from_millis(100)).await;
}
while let Some(word) = rx.recv().await { ... }       // starts only after the loop above is over
```

Async is not a device that runs code at the same time. One async block runs from top to bottom, and at an `.await` **the whole block** pauses. To make sending and receiving progress together, split them into **different futures** and run those together with `join` or `spawn_task`.

## When a Sender goes away

| The sending block | `tx` is | `tx` is dropped when |
|---|---|---|
| `async { tx.send(..) }` | Borrowed | The outer block that owns `tx` ends |
| `async move { tx.send(..) }` | Taken | That block ends |

Without `move` there is a ring. The receiving loop ends when `tx` is gone, `tx` is gone when the outer block ends, the outer block ends when `join` is done, and `join` is done when the receiving loop ends. The compiler does not catch this. The program just never ends.

If `tx.clone()` added senders, **the original and every clone** have to be gone before the channel closes.

## What trpl::channel really is

`trpl::channel()` is tokio's `mpsc::unbounded_channel()`. There is no limit on the number of messages it holds, so `send` never has to wait, and so it is not async.

In real projects you more often see a channel **of a fixed size**, such as `tokio::sync::mpsc::channel(100)`. When it is full, `tx.send(v).await` waits until there is room. A slow receiver makes the sender slow down by itself. This is called backpressure.

## Reviewer's checkpoints

- **What ends the receiving loop.** Count the `Sender`s: one original, and one per `clone()`. Check where each is dropped. If even one stays alive outside, the loop does not end.
- **Whether the sending block has `move`.** Without it the block only borrows `tx`, and `tx` lives on after the block ends.
- **Whether `clone()` comes before the `async move`.** If the block that takes `tx` is made first, a `tx.clone()` after it is `E0382`.
- **Code that sends everything and then receives, in one block.** The receiving side does not run while it sends. Messages pile up in the queue and come out all at once.
- **`send(..).unwrap()`.** It panics if the receiver ends first. Where the receiver may stop early, treat `Err` as the signal "stop sending".
- **Code that keeps sending into an unbounded channel.** With a slow receiver the queue grows without end. Where memory can matter, use a channel of a fixed size.
