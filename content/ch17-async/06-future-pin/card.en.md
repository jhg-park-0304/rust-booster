## The model in one line

**A future is a value with one method, `poll`. When the runtime calls `poll`, the future answers "done (`Ready`)" or "not yet (`Pending`)". `.await` compiles to code that has `poll` repeated until `Ready` comes.**

```rust
pub trait Future {
    type Output;

    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}

pub enum Poll<T> {
    Ready(T),
    Pending,
}
```

## The four parts of poll

| Part | Meaning |
|---|---|
| `type Output` | The type of the value it produces when it finishes. The same place as `Item` of `Iterator` |
| `Poll<Self::Output>` | `Ready(value)`: it is done. `Pending`: ask again later |
| `cx: &mut Context<'_>` | The line for "I will let you know when it is worth asking again". It is in `cx.waker()` |
| `self: Pin<&mut Self>` | It can be polled only under the guarantee that this future is not moved in memory |

## Pending is a promise

A runtime does not keep prodding a future that answered `Pending`. **It does not poll it again until the waker is called.** So a future that returns `Pending` has to have arranged "I will wake you when I am ready". `trpl::sleep` leaves its waker with a timer, and `rx.recv()` with the channel.

You rarely implement `Future` yourself: `async` makes it for you. Still, knowing this structure explains why the turn passes only at an `.await` (17.3). An `.await` is the place where, if the inner future gives `Pending`, the outer future gives `Pending` too and returns.

## Every async block has its own type

For each async block and each async fn the compiler makes **one type with no name**: a state machine that holds the state between the `.await`s.

| Code | Type | Together in a `Vec` |
|---|---|---|
| Two `async { .. }` | Different, even with the same `Output` | `E0308` |
| `fetch(1)`, `fetch(2)` (the same async fn) | The same | Fine |
| `Box::pin(a)`, `Box::pin(b)` | Can be made `Pin<Box<dyn Future<Output = T>>>` | Fine |

The way to treat different futures as one type is a trait object (`dyn Future`, chapter 18), and that is where `Pin` comes in.

## Pin and Unpin

The state machine of an async block can hold **a reference to another field of itself.** A local variable that lives across an `.await` is stored together with a reference to that variable. Move such a value to another place in memory and the reference points at the old address.

| Name | Kind | Meaning |
|---|---|---|
| `Pin<P>` | A type that wraps a pointer (`&mut T`, `Box<T>`) | The value pointed at **is not moved any more** |
| `Unpin` | A marker trait, implemented automatically like `Send` | This type is safe to move. It is free even inside a `Pin` |

Most types are `Unpin`. Not being `Unpin` is the special case, and the futures made by async blocks are the main example.

| Way of pinning | Where the value sits | Where it fits |
|---|---|---|
| Just `.await` | The compiler takes care of it | Nearly every case |
| `pin!(fut)` | The stack of the current scope | When it is used only inside this function |
| `Box::pin(fut)` | The heap | When it is returned from a function or put in a collection |

```rust
let jobs: Vec<Pin<Box<dyn Future<Output = ()>>>> =
    vec![Box::pin(build), Box::pin(lint), Box::pin(docs)];
trpl::join_all(jobs).await;
```

## How you meet it in an error

```text
error[E0277]: `dyn Future<Output = String>` cannot be unpinned
   = note: consider using the `pin!` macro
           consider using `Box::pin` if you need to access the pinned value outside of the current scope
```

A `Box<dyn Future>` can be used as a future only when the future inside is `Unpin`. Change `Box::new` to `Box::pin`, and the type to `Pin<Box<dyn Future<..>>>`.

## The Stream trait

```rust
trait Stream {
    type Item;

    fn poll_next(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<Self::Item>>;
}
```

| Method | What it returns | Meaning |
|---|---|---|
| `Iterator::next` | `Option<Item>` | There is a value, or it has ended |
| `Future::poll` | `Poll<Output>` | It is done, or not yet |
| `Stream::poll_next` | `Poll<Option<Item>>` | There is a value, or it has ended, or not yet |

Implement only `Stream`, and `StreamExt` puts `next`, `filter` and `map` on top.

## The reviewer's checkpoints

- **Every path on which a hand-written `poll` returns `Pending`.** Does each of them leave the waker somewhere. Miss one and the future does not wake up.
- **`cannot be unpinned`.** A `pin!` or `Box::pin` is missing. The note says which of the two.
- **A function that returns `Pin<Box<dyn Future<..>>>`.** Check that it is really needed. Written as an `async fn` that awaits inside, it often needs neither `Box` nor `Pin`. `Box::pin` allocates on the heap at every call.
- **Do the futures put in a `Vec` come from the same function.** If so, no `Box` is needed.
- **`Pin` all over application code.** `Pin` is mostly a tool of libraries and runtimes. Ask whether there is a simpler shape.
