## The one-line model

**Put a job (a closure) in a `Box` and send it down a channel, and let the workers share the one receiving end through an `Arc<Mutex<_>>`. Hold the lock only while taking a job out, and let go of it while doing the job.**

```rust
use std::sync::{Arc, Mutex, mpsc};
use std::thread;

type Job = Box<dyn FnOnce() + Send + 'static>;

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: mpsc::Sender<Job>,
}

impl ThreadPool {
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }
        ThreadPool { workers, sender }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        self.sender.send(Box::new(f)).unwrap();
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let job = receiver.lock().unwrap().recv().unwrap();   // take one out, and let go of the lock here
                println!("Worker {id} got a job; executing.");
                job();
            }
        });
        Worker { id, thread }
    }
}
```

## Reading the type from the outside in

`Arc<Mutex<mpsc::Receiver<Box<dyn FnOnce() + Send + 'static>>>>` is the longest type in this book. Each layer is the answer to one problem.

| Layer | The problem it solves | Without it |
|---|---|---|
| `Arc` | several workers own it together | `E0382`, nothing to give to the second worker |
| `Mutex` | only one takes at a time | `E0277` cannot be **shared** between threads safely |
| `Receiver` | waits when there is no job, wakes when one comes | a loop that keeps checking by hand |
| `Box<dyn ...>` | lines up closures of all sorts of types in one queue | every closure has its own type, so they do not fit one channel |
| `FnOnce()` | a job is taken out and called once | |
| `Send` | a job is sent to another thread | `E0277` cannot be **sent** between threads safely |
| `'static` | nobody knows when it will run | something borrowed may disappear first |

Turning it into a `dyn` erases what the closure's own type knew, so the `Send` has to be written again next to the `dyn`.

## How long the lock lives

This is the most important table of the lesson. Neither the compiler nor a test that looks at results tells you.

| Code | The lock while working | Done at the same time |
|---|---|---|
| `let job = receiver.lock().unwrap().recv().unwrap(); job();` | released | as many as there are workers |
| `while let Ok(job) = receiver.lock().unwrap().recv() { job(); }` | **held** | **1** |
| `match receiver.lock().unwrap().recv() { Ok(job) => job(), .. }` | **held** | **1** |

The temporaries of a `let` statement go away at the `;`, and those of a `while let` or a `match` when the body ends. It is a rare case in which the short and pretty one is wrong.

When there is no work, it is fine that one worker holds the lock while waiting in `recv()`. The others have nothing to do anyway and wait at `lock()`. When a job comes, that one takes it out and lets go of the lock, and the next steps up to `recv()`.

## When a job panics

Unlike a thread made per request, the threads of a pool are used again.

| | What is lost |
|---|---|
| A thread per request | that request |
| A pool that works with the lock released | that request and **one worker** |
| A pool that works with the lock held | **the whole pool,** through poisoning |

Pools in real use stop the panic with `catch_unwind` where the job is called.

## Reviewer's checkpoints

- **Is there a `lock()` on the first line of a `while let`, a `match` or a `for`?** The lock is held through the whole body.
- **The `unwrap()` of `recv()` and `send()`.** It is an `Err` when the other side is gone. See when that is, and whether a panic is right then.
- **Does the queue have a limit?** `mpsc::channel()` piles up without end. `mpsc::sync_channel(n)` stops at `n`.
- **Does the worker survive a panicking job?**
- **Is there a test that checks it runs at the same time?** A test that looks only at results passes with one at a time too.
- **Is a `Send` missing from a `Box<dyn Trait>` that needs it?** The error comes at the `spawn`, not at the definition.
