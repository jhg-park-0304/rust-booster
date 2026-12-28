## What this unit does

In the six units before this one, the compiler and the result of running knew the answer. Here you look at **code that compiles, has no warnings, and whose test output is right.** Whether code that uses threads is correct is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Among implementations with the same output, pick the one that fits the requirements and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are assessed against a rubric. A right pick whose reasons do not connect to the requirements gets partial credit.

## This chapter's angle: what the compiler guaranteed and what it did not

If Rust code that uses threads compiled, the following can be trusted.

| What the compiler guaranteed | What keeps it |
|---|---|
| Two threads do not change the same value with no lock | `Send`, `Sync`, and `Mutex` holding the value inside |
| A thread does not point at a value that is already gone | `'static`, scopes |
| The side that handed a value over does not use it again | the move of ownership in `move` and `send` |

The bugs that are hardest to find in other languages drop out here. So the effort of a review can go to **the rest.** rustc does not check the following.

| Not checked | Example | Symptom |
|---|---|---|
| Who waits for whom | `join()` while holding a guard, two locks in different orders | Stuck. No message |
| What gets in between locks | the `lock()` that checks and the `lock()` that changes are separate | A wrong value now and then |
| How long a lock is held | a network call while holding a guard | Does not run in parallel |
| Whether a channel closes | an unused `Sender` is alive | Never ends |
| Who sees a thread's failure | the handle is thrown away | A result is quietly missing |
| Whether the sharing is needed | `Arc<Mutex<_>>` where results are only given back | Behaves correctly. Brings in all the dangers above |

These defects have in common that they **do not show up well in tests**, because they appear only when the timing is right. A test passing 100 times is evidence about no row of this table. It is one of the rare areas where reading the code is a more reliable check than running it.

## The order of reading

**1. Ask first whether shared state is needed.**

| What the thread does | The simplest structure |
|---|---|
| Gives back one result | the value of `join()` |
| Sends several results, as they come | a channel |
| Ends inside the calling function, and only reads data | borrow with `thread::scope` |
| Outlives the function, and only reads data | `Arc<T>` |
| Has to see the others' changes while running | `Arc<Mutex<T>>`, or an atomic for one number |

The further down, the more there is to review. If a row lower down was used for a problem a row higher up solves, that is the first comment.

**2. At each `lock()`, mark how far the guard lives.** To the end of the scope if it is put in a variable, otherwise to the end of that statement.

**3. For each stretch where a guard is alive, look at the calls inside it.**

| Inside the stretch | What to ask |
|---|---|
| another `lock()` | Is there a place that takes these two locks in the opposite order? |
| `join()`, `recv()` | Does the one being waited for need this lock? |
| I/O, `sleep`, a long computation | May the other threads wait that long? |
| `unwrap()`, index access | A panic here poisons this `Mutex` |

**4. Look at functions that lock the same `Mutex` twice.** If the decision uses a value read under the first `lock()` and the change happens under the second, another thread can get in between.

**5. Look at the ends of threads and channels.** Is every handle joined? For the receiving loop to end, which `Sender` has to be dropped, and when?

## The three parts of a good review comment

1. **Where.** Point at the lines.
2. **Why.** Say what happens under which order of execution. "There is a race" alone is weak. "Thread A reads a stock of 1 on line 26, and before it reaches line 33 thread B reads 1 on line 26 too. Both subtract" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Grade | Meaning |
|---|---|
| major | Under some order of execution it gets stuck, gives a wrong value or panics. The required parallelism is not there |
| minor | Behaves correctly, but pays for a lock that is not needed or is harder to read |
| nit | Style |

## Do not write a claim you have not checked

The following are not problems in this chapter's code.

- **`*m.lock().unwrap() += 1;` does not lose an addition.** The guard lives to the end of that statement, so nobody gets in between the read and the write.
- **`Arc::clone` does not copy the value.** All the threads see the same value.
- **A function calling `lock()` twice on the same `Mutex` is not thereby a deadlock.** If the first guard is already gone, the second `lock()` simply locks. It gets stuck when it locks again **with the first guard still alive.**
- **A struct with `Mutex` fields needs no `unsafe impl Sync`.** If all its fields are `Sync`, the struct is automatically `Sync`.
- **`lock().unwrap()` is not a defect in itself.** It is the choice "if another thread panicked holding the lock, I stop too". Point at it only when that choice goes against the requirements.
- **Not knowing the order in which threads end does not make the order of the results wrong.** Calling `join()` in the order the handles were made gives the values in that order.

Write a comment when you can point at an order of execution that really gets stuck or goes wrong. If you are not sure, write it as a question. The grading of this unit counts wrong claims separately, too.

## This chapter's checklist

- **Need.** Can this `Arc<Mutex<_>>` be replaced by the value of `join()`, a channel or a scope?
- **Guards.** Wherever the result of `lock()` is put in a variable, is there another `lock()`, a `join()`, a `recv()` or a slow call inside its scope?
- **Order.** Do all places holding two or more locks take them in the same order? Can it be changed to hold only one at a time?
- **Check and change.** Is the guard under which the deciding value was read the same guard that changes the value?
- **Values that change together.** Are two values that must always agree in different `Mutex`es?
- **Ends.** Is every handle joined? Is no unused `Sender` left alive?
- **Failure.** If one thread panics, what do the others and `main` see?
- **unsafe.** Is there an `unsafe impl Send` or `unsafe impl Sync`?
