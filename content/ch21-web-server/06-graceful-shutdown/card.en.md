## The one-line model

**The pool's `Drop` does two things, in this order. First it gets rid of the `Sender` to announce "there is no more", and then it `join`s the workers. In the other order they wait for each other and get stuck.**

```rust
pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());                    // 1. close the channel

        for worker in self.workers.drain(..) {       // 2. wait
            println!("Shutting down worker {}", worker.id);
            worker.thread.join().unwrap();
        }
    }
}
```

```rust
// the worker's loop: ends when the channel is closed and empty
loop {
    let message = receiver.lock().unwrap().recv();
    match message {
        Ok(job) => job(),
        Err(_) => break,
    }
}
```

Taking it out first with `let message = ...;` is for the reason seen in the lesson before. Joined into `match receiver.lock().unwrap().recv()`, it holds the lock while working.

## How it ends

| Step | main | Worker |
|---|---|---|
| 1 | drops `sender.take()` | goes on with its job |
| 2 | waits at `join()` | takes out all the jobs left in the queue and does them |
| 3 | | empty and closed. `recv()` gives `Err`, `break` |
| 4 | `join()` returns. On to the next worker | the thread has ended |

A closed channel does not throw away the jobs left. `recv()` gives `Err` **only when it is closed and empty.**

## Ways to take a value out of `&mut self`

`drop` only borrows `self`. But `join` and `drop(sender)` consume the value. Taking a field out of a borrowed struct leaves a hole (`E0507`), so something is left in its place.

| What to take out | How | What is left |
|---|---|---|
| all elements of a `Vec` | `drain(..)` | an empty `Vec` |
| a value with a `Default` | `std::mem::take(&mut self.x)` | the default |
| a value with no "empty" | wrap it in an `Option` and `take()` | `None` |

`Option` is the last choice. Wrapping a value that is always there in an `Option` brings an `as_ref().unwrap()` to every place that uses it.

## The body of `drop` and the fields

```text
pool goes out of scope
  1. the body of Drop::drop
  2. the fields are dropped in the order they are declared
```

Even without implementing `Drop`, the `Sender` goes away in step 2. **The moment you write code that waits** in the body, what used to happen by itself in step 2 has to be pulled forward into the body.

## What `Drop` cannot do

| What it cannot do | Why | Instead |
|---|---|---|
| Return a failure | There is no return type | Provide a separate `shutdown()` to call directly |
| Panic safely | If already panicking, the program aborts | Only record it, with `if let Err(_) = worker.join()` |
| Always be called | Ctrl-C, `process::exit` and `mem::forget` do not call `Drop` | Receive the signal and let `main` end normally |
| Limit the time | `join()` has no limit | Wait for a "finished" signal with `recv_timeout` |

## Reviewer's checkpoints

- **For every `Drop` with a `join()`, is the line that ends that thread above the `join()`?** If you cannot see that line, it gets stuck.
- **Is a copy of the `Sender` left somewhere?** With a single `clone` alive, the channel does not close.
- **Was a `.clone()` suggested by the compiler accepted as it was?** The types fit, and the meaning may have changed.
- **`recv().unwrap()` in a worker.** It panics at every normal shutdown.
- **`unwrap()` inside a `Drop`.** It skips the rest of the cleaning up, and aborts if already panicking.
- **Does a test guess the end with `sleep`?** Dropping the pool waits exactly.
