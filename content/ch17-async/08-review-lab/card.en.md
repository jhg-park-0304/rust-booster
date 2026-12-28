## What this lesson does

In the seven lessons before this one, the compiler and the program's output knew the answer. Here the code **compiles, has no warnings, and passes its test.** Whether async code is right is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Among implementations with the same output, pick the one that fits the requirements and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are graded against a rubric. A right pick with a reason that does not connect to the requirements gets partial credit.

## From `trpl` to tokio

The code of the earlier lessons used the `trpl` crate, following the Book. `trpl` is a thin crate that re-exports names of tokio and futures. Real code shows the names of tokio as they are, so the code of this lesson is written with tokio. What they do is the same.

| Earlier lessons | This lesson | The difference |
|---|---|---|
| `trpl::block_on(async { .. })` | `#[tokio::main] async fn main() { .. }` | The macro makes the runtime and runs the body of `main` on it |
| `trpl::spawn_task` | `tokio::spawn` | The same function |
| `trpl::sleep` | `tokio::time::sleep` | The same function |
| `trpl::join`, `trpl::join!` | `tokio::join!` | Polls them together inside one task. The result is a tuple in the order of the arguments |
| `trpl::join_all` | `futures::future::join_all` | The same function |
| `trpl::select`, `trpl::race` | `tokio::select!` | A macro. How to read it is below |
| The `timeout` built by hand in 17.3 | `tokio::time::timeout` | `Ok(value)` if done in time, `Err` if not |
| `trpl::channel()` | `tokio::sync::mpsc::unbounded_channel()` | The same function. The one with a limit is `mpsc::channel(n)`, sent to with `send(..).await` |

This is how to read `tokio::select!`.

```rust
tokio::select! {
    _ = &mut stop => break,
    job = jobs.recv() => handle(job).await,
}
```

| Place | Meaning |
|---|---|
| Right of `=`, left of `=>` | A future in the race. All of them are polled together |
| Left of `=` | The pattern that receives the result of the future that completed first |
| Right of `=>` | The block of the winner. It runs **after the other futures are dropped** |

When several branches are ready, one of them is picked at random. With `biased;` at the top, they are checked from top to bottom.

## The view of this chapter: what the compiler guaranteed and what it did not

If async Rust code compiled, these can be trusted.

| What the compiler guaranteed | What enforces it |
|---|---|
| No data race even though a task moves between threads | The `Send` that `tokio::spawn` asks for |
| A task does not point at a value that is already gone | The `'static` that `tokio::spawn` asks for |
| A future that points into itself is not moved in memory | `Pin` |

rustc does not check these.

| Not checked | Example | Symptom |
|---|---|---|
| At which `.await` a future is dropped | A `timeout` or `select!` wraps a change made in two steps | State is left half changed. No error, no panic |
| What is waited for while holding a guard | A guard crosses an `.await` | Everyone waits for as long as that `.await`. Inside one task, it gets stuck |
| Whether independent work overlaps | One `.await` at a time in a `for` | The result is right. It is slow |
| Who stops a spawned task | The `JoinHandle` is thrown away | Work nobody waits for goes on running |
| How long it runs with no `.await` | `std::thread::sleep` or a long computation in an async fn | Other futures starve |
| How far a queue piles up | A channel with no limit, a `spawn` per event | Memory grows |

The defects of chapter 16 showed "when the timing was right". The defects of this chapter show **when the other side is slow.** The stand-ins of a test are fast, so no limit is hit, no queue fills, and nobody measures the time taken.

## The order of reading

**1. Ask three things at every `.await`.**

| What to ask | What to look at |
|---|---|
| May it be dropped here? | Is this future wrapped in a `timeout`, `select!` or `abort()`? Are the lines before and after this `.await` one change that belongs together? |
| May another future run here? | Is there a guard alive across this `.await`? |
| Did the line before have to be waited for? | Does this `.await` use the result of the one before? If not, they can be overlapped with `join` |

**2. See whose the future is.**

| How it was made | Whose it is | When the caller is dropped |
|---|---|---|
| `.await`, `join!`, `select!` | A value inside the calling future | Dropped with it |
| `tokio::spawn` | The runtime's | Goes on running |

Work that has to reach its end fits `spawn`, and work that has to stop with its caller fits `join`.

**3. Mark the range a `timeout`, `select!` or `abort()` wraps.** See whether there is work inside it that must not end half done. In a `select!`, only the futures on the left of `=>` can be dropped.

**4. Mark the stretch each guard lives for at every `lock()`, and see whether there is an `.await` inside it.** If there is none, the std `Mutex` is right.

**5. Look at the limit and the end of each channel.** Can the sending side stay faster for long, with no limit? For the receiving loop to end, which `Sender` has to be dropped, and when?

## The three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens in which situation. "It is not cancel safe" alone is weak. "If the bank is slower than `LIMIT`, `timeout` drops the future at the `.await` on line 45. Line 41 has already taken the money out and line 47 never runs" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Grade | Meaning |
|---|---|
| major | In some situation the state goes wrong, it gets stuck, or memory grows without end. The concurrency asked for is not delivered |
| minor | It behaves correctly but pays a cost it does not need, or is made harder to read |
| nit | Style |

## Do not write a claim you have not checked

These are not problems in the code of this chapter.

- **A std `Mutex` inside an async fn is not a defect in itself.** Used briefly, with no guard crossing an `.await`, it is the right tool. The documentation of tokio recommends as much.
- **`tokio::time::sleep(..).await` does not block the thread.** `std::thread::sleep` does. Check which `sleep` it is on the `use` line.
- **Not every async call without an `.await` is a bug.** A future handed to `join!`, `timeout` or `tokio::spawn` is polled there. The one that never runs is a future thrown away without being handed anywhere.
- **In a stretch with no `.await`, no other future of the same task can get in.** A check and a change under one guard, with no `.await` between them, are not a race.
- **The order of the results of `join` is not the order of finishing.** It is the order the arguments were written in.
- **`tokio::spawn` is not faster than `join`.** When the work is mostly waiting, the waits overlap just as well with `join`.

Write a claim when you can point at the situation in which the state really goes wrong or the program really gets stuck. If you are not sure, write it as a question. The grading of this lesson counts wrong claims separately.

## The checklist of this chapter

- **Cancellation.** Is there a change made in two steps inside the range a `timeout`, `select!` or `abort()` wraps?
- **Guards.** Is there a guard that lives across an `.await`?
- **Sequential.** Is an `.await` in a `for` waiting for independent work one at a time?
- **Ownership.** Who waits for a task made with `tokio::spawn`, and who stops it? Was the handle thrown away?
- **Blocking.** Is there a call in an async fn that takes long with no `.await`?
- **Limits.** Do the channels and the number of tasks have a limit? Who waits when it is full?
- **The end.** Is the shutdown signal a future? Can it wake a task that is waiting?
- **Need.** Is this really a place for `Pin<Box<dyn Future>>`, the `Mutex` of tokio or a `spawn`? Would an `async fn`, the std `Mutex` or `join` do?
