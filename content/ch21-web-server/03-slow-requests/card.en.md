## The one-line model

**Choosing the structure of a server is choosing "who waits when a slow request comes" and "who decides how many are done at the same time".**

```rust
// one at a time: takes the next only when the one before has ended
for stream in listener.incoming() {
    handle_connection(stream.unwrap());
}

// a thread per request: nobody waits for anybody. The visitors decide how many there are
for stream in listener.incoming() {
    let stream = stream.unwrap();
    thread::spawn(|| handle_connection(stream));
}

// a pool: nobody waits for anybody, but up to 4 at most. Beyond that they queue up
let pool = ThreadPool::new(4);
for stream in listener.incoming() {
    let stream = stream.unwrap();
    pool.execute(|| handle_connection(stream));
}
```

The three `for` loops are nearly the same. One line has changed, and that line settles the character of the server. The `ThreadPool` of the third does not exist yet. We build it from the next lesson on.

## The three structures side by side

| | One at a time | A thread per request | A thread pool (N) |
|---|---|---|---|
| When one slow request comes | everyone waits | nobody waits | N-1 places are left |
| When very many slow requests come | everyone waits | threads grow without end | N run and the rest wait |
| Who decides how many run at once | we do | **the visitors** | we do |
| When one request panics | the server ends | only that request fails | depends on how it is made. If not caught, there is one place less |
| Amount of code | the least | one line more | make a pool or bring one in |

Besides these there is the async of chapter 17. It serves thousands of connections with a few threads, and suits **work that is mostly waiting.** Most web servers written in Rust for real use are async. A thread pool still has its place there, as where work that keeps the CPU busy is sent (`spawn_blocking`).

## Making them wait, or turning them away

Put a limit on how many run at once, and the question arises: **where are the requests beyond it?**

| Where | Who looks after it |
|---|---|
| Connections not yet `accept`ed | the operating system's queue. It has a limit |
| Work that was `accept`ed and waits its turn | our program's queue. **With no limit set, memory is the limit** |

When the queue is too long, it can be better to turn a request away at once with `503` than to make it wait. A visitor whose answer will come in 10 seconds may have left already.

## What is handed to a thread

The conditions of `thread::spawn` are the ones seen in chapter 16.

| Condition | What it means here |
|---|---|
| `FnOnce` | One request is handled once. `stream` may be consumed inside |
| `Send` | `TcpStream` is `Send`. It can be handed over |
| `'static` | The thread outlives one turn of the loop. Take it, do not borrow it |

If the body of the closure uses `stream` **by value,** it takes it even without `move`. If it only borrows, it is `E0373`.

## Reviewer's checkpoints

- **Does it make as many threads as something from outside?** If that number is of connections, messages or files in a list, a limit is needed.
- **Is there a place where one request makes another wait?** Look at the handling loop, the only lock, the only worker.
- **Where does the overflow pile up?** Does that place have a limit? What does a visitor receive beyond it?
- **Is the work waiting or computing?** Waiting can be done by many at once, while computing gets no faster by running more than there are CPU cores.
- **Does the waiting have an end?** However many threads there are, N requests that never finish stop the whole pool. A timeout is needed.
