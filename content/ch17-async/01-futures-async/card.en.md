## The model in one line

**Calling an `async fn` does not run its body: it makes a future. A future runs when it is `.await`ed. `.await` can only be written inside async code, and the outermost future is run by a runtime.**

```rust
async fn greet(name: &str) -> String {      // calling it returns a future
    format!("hello, {name}")
}

fn main() {
    trpl::block_on(async {                  // makes a runtime and runs this future to the end
        let fut = greet("ferris");          // nothing has run yet
        let text = fut.await;               // the body runs here
        println!("{text}");
    });
}
```

## What async makes

| You write | The compiler makes |
|---|---|
| `async fn f(x: T) -> U` | `fn f(x: T) -> impl Future<Output = U>`. The body goes inside the future |
| `async { ... }` | A future value that runs the block. The block itself is not run |
| `async move { ... }` | The same, and it takes ownership of the variables it uses into the future |
| `fut.await` | Runs `fut` to the end and takes out its `Output`. If it is not done yet, the code pauses here and continues later |

Futures are **lazy**, like the iterators of chapter 13 that did nothing until `next` was called. `thread::spawn` started running its closure at once (16.1), but making a future runs not one line of it.

`.await` goes after the value, so it fits in a method chain: `trpl::get(url).await.text().await`.

## The runtime

The code that runs futures is a **runtime**. Rust's standard library has none. It comes from a crate.

| Code | Result |
|---|---|
| `async fn main()` | `E0752`. Nothing would run the future that `main` returns |
| `fut.await` inside a plain `fn` | `E0728`. `.await` is only for async functions and async blocks |
| `trpl::block_on(fut)` | Makes a runtime and runs `fut` to the end, **blocking the current thread** meanwhile. Returns the `Output` |
| `#[tokio::main] async fn main()` | A macro rewrites it into the `block_on` shape above. The most common shape in real projects |

`block_on` is the one door from sync code into async code. Inside it, code carries on with `.await`.

## The crates of this chapter

The Book writes this chapter's code with the `trpl` crate, a thin crate that re-exports parts of tokio and futures under its own names.

| `trpl` | What it really is |
|---|---|
| `trpl::block_on(fut)` | tokio's `Runtime::new().unwrap().block_on(fut)` |
| `trpl::sleep(d)` | `tokio::time::sleep(d)`. A future that waits without blocking the thread |
| `trpl::select(a, b)` | A function built on `futures::future::select` |
| `trpl::spawn_task`, `trpl::join`, `trpl::channel` | Covered in 17.2 |

In this app, the problems of chapter 17 and the run box under them can use `trpl`, `tokio` and `futures`. `trpl::get` and `trpl::Html`, which the Book's first example uses, are not there, because problems run without a network.

## select and Either

`trpl::select(a, b).await` runs two futures together and returns **the value of the one that finishes first.** Either one may win, so the result is an `Either` and not a `Result`.

```rust
match trpl::select(a, b).await {
    Either::Left(value) => ...,      // the first argument, a, finished first
    Either::Right(value) => ...,     // the second argument, b, finished first
}
```

The future that lost is dropped. **Dropping a future is how it is cancelled.** It goes no further than the `.await` it was paused at.

## Reviewer's checkpoints

- **An async function that is called and not `.await`ed.** Where the value is used, a type error shows it. Where it is not used (`save(line);`), there is only a warning and the work **does not run.** `let _ = save(line);` turns even the warning off.
- **Futures run in the order they are `.await`ed, not the order they were made.** `a.await; b.await;` starts `b` after `a` has finished. They do not run concurrently (for that, `join` in 17.2).
- **A `block_on` called again inside async code.** It compiles and panics when run. Inside async code, carry on with `.await`.
- **What the loser of a `select` was doing.** Check that it may be dropped halfway: it can be dropped with a file half written, or right after taking a message off a queue.
- **Where the `.await`s are.** A function can pause and continue only at an `.await`. The code between two `.await`s runs without a break.
