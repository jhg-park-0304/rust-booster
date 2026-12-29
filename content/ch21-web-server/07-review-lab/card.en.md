## What this unit does

In the six units before this one, the compiler and the result of running knew the answer. Here you look at **server code that compiles, has no warnings, and whose test output is right.**

| Kind | What you do |
|---|---|
| Compare | Among implementations with the same output, pick the one that fits the requirements and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are assessed against a rubric. A right pick whose reasons do not connect to the requirements gets partial credit.

## This chapter's angle: do not trust the other side

The code so far mostly received values we made ourselves. A server receives **bytes sent by someone unknown.** So the same code reads differently.

| Code | In a function used among ourselves | In a server |
|---|---|---|
| `unwrap()` | the claim "this does not fail here" | Can a visitor break that claim? |
| `read()` | reads to the end of the file | If the other side sends nothing, how long does it wait? |
| `format!("pages{path}")` | joining strings | What can come in as `path`? |
| `channel()` | put in and take out | How big does it grow if someone puts in fast? |
| a panic | reports a bug in the program | Who else stops along with it? |

Tests miss these for the same reason. **The visitors in a test are polite.** They come one at a time, send the request in one go, look only for pages that exist, and use only ASCII.

## The order of reading

**1. Follow one request.** Connect, read, parse, handle, write, close. At each line ask **what a visitor can send here, and when they can stop.**

**2. Look at how far a failure spreads.**

| What failed | Where it should stop | What to check |
|---|---|---|
| Parsing one request, reading a file | That request. Answer with a 4xx or 5xx | Does `handle` return a `Result`? |
| The connection broke | That connection | The `unwrap()` on writing |
| A job panicked | That job | Does the worker survive, and was it holding a lock? |
| Accepting one connection failed | That connection | An `unwrap()` inside `incoming()` ends the accepting loop |

**3. For every line that waits, check its end.**

| Line | What has to come for it to end |
|---|---|
| `lines()`, `read_to_string` | An empty line, or the end of the connection |
| `lock()` | The worker holding the guard letting it go |
| `recv()` | A job, or the drop of every `Sender` |
| `join()` | That thread ending. Is the line that makes it end above? |

**4. Look for the limits.** The number of workers, the length of the queue, the size of a request, the time to wait. If any of the four is not set, someone outside gets to set it.

**5. Check that it really runs at the same time.** With a `lock()` on the first line of a `while let` or a `match`, the pool is the same as one with a single worker.

## The three parts of a good review comment

1. **Where.** Point at the lines.
2. **Why.** Say which visitor doing what makes what happen. "Error handling is lacking" is weak. "A request for a missing page panics on line 58, and that worker is gone" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Grade | Meaning |
|---|---|
| major | One request affects other visitors, something goes out that must not, the answer is wrong, or the required concurrency is not there |
| minor | Meets the requirements now, but wastes resources or is weak in a rare situation |
| nit | Style |

## Do not write a claim you have not checked

The following are not problems in this chapter's code.

- **Closing the channel does not throw away the jobs left.** `recv()` returns `Err` after giving them all.
- **`Arc::clone(&receiver)` does not make more receivers.** Each job goes to one worker only.
- **`'static` is not leaked memory.** It is the condition that nothing borrowed is inside.
- **After `BufReader::new(&stream)` you can still write to `stream`.** The borrow ends when the reading is done.
- **One worker waiting at `recv()` with the lock held while there are no jobs is fine.** The others have nothing to do either.
- **`lock().unwrap()` is not a defect in itself.** If nothing can panic in the stretch that holds the lock, it is not poisoned.

## This chapter's checklist

- **Input.** Does a value the visitor decides reach an `unwrap()`, an index or a file path?
- **Boundaries.** By what does it know the end of a request? Is `Content-Length` a number of bytes?
- **Locks.** Are the statement that takes a job out and the one that does it separate?
- **Spreading.** Where does the failure of one request, or of one worker, stop?
- **Limits.** Are there limits on workers, the queue, the size of a request and time? What happens when it is full?
- **Ending.** Is the line that closes the channel before the `join()`?
- **Structure.** Do these connections end soon, or wait for long? Are the waiting work and the computing work separate?

## The whole book on one page

As this is the last chapter, here are the questions to ask when reviewing Rust code you have not seen before.

| Question | Learned in |
|---|---|
| Who owns this value, and is this function taking it when borrowing would do? | Chapter 4 |
| Does a type allow a state that cannot exist? | Chapters 5, 6, 18 |
| Does this name have to be visible outside? | Chapter 7 |
| Are the number of characters and the number of bytes mixed up? | Chapter 8 |
| Is this failure a `Result` or a panic, and who decided? | Chapter 9 |
| What do this bound and this lifetime promise the caller? | Chapter 10 |
| Does this test fail when the code is wrong? | Chapter 11 |
| Are the `clone()` and the `collect()` there because they are needed? | Chapter 13 |
| Does the problem this smart pointer solves really exist here? | Chapter 15 |
| How far does the lock live, and who waits for whom? | Chapters 16, 21 |
| Is there a stretch that runs long with no `.await`? | Chapter 17 |
| Does a `_` swallow a case that will be added later? | Chapter 19 |
| Are the conditions this `unsafe` relies on written down, and kept? | Chapter 20 |

Questions the compiler answers are not in this table. What is left is the work of the person reviewing.
