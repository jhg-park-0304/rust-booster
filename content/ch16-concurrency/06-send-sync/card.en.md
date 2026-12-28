## The one-line model

**`Send` marks "this value may be moved to another thread", and `Sync` marks "several threads may look at this value together through `&`". Both are traits with no methods, and the compiler attaches them automatically by looking at what the type is made of.**

The two traits are tied together by one sentence. **`T` being `Sync` is the same as `&T` being `Send`.** If a reference may be sent to another thread, the value is one that several threads may look at together.

## Type by type

| Type | `Send` | `Sync` | Why |
|---|---|---|---|
| `i32`, `String`, `Vec<String>` | yes | yes | No shared state. Cannot be changed through `&` |
| `Rc<T>` | no | no | Counts with ordinary addition |
| `Cell<T>`, `RefCell<T>` | yes | no | Moving it whole is fine. It can be changed through `&`, and that check is not safe across threads |
| `Mutex<T>` | yes | yes | It can be changed through `&`, but the lock lets in one thread at a time |
| `Arc<T>` | when `T` is `Send` and `Sync` | same | Sending an `Arc` makes several threads look at the `T` inside together |
| `MutexGuard<T>` | no | yes | The thread that locked has to unlock |
| `mpsc::Receiver<T>` | yes | no | There is one receiving end. It can be moved, not used together |

A "yes" in the table assumes the `T` inside meets the condition too. `Mutex<T>` is `Send` and `Sync` only when `T` is `Send`. `Mutex<Rc<i32>>` is not `Sync`.

## It is decided automatically

```rust
struct Job {
    id: u32,              // Send
    label: Rc<String>,    // not Send
}                         // so Job is not Send either
```

A struct or an enum is **`Send` if all of its fields are `Send`**, and the same goes for `Sync`. A closure is `Send` if every value it captured is `Send`. You do not write the `impl` yourself. Changing one field to an `Rc` makes every type that contains that type lose `Send` along with it.

## Where they are required

| Place | Requirement |
|---|---|
| `thread::spawn(f)` | `f` is `Send + 'static`, the returned value is `Send + 'static` |
| `s.spawn(f)` inside a scope | `f` is `Send`. `'static` is not required |
| A `Sender<T>` or `Receiver<T>` given to a thread | `T` is `Send` |
| An `Arc<T>` given to a thread | `T` is `Send + Sync` |

`Send` and `Sync` are only bounds written in these signatures. The language has no special rule about threads; trait bounds do the work. A generic function you write yourself has to state the same bound if it gives a value to a thread.

```rust
fn run_later<T: Display + Send + 'static>(value: T) -> JoinHandle<()> {
    thread::spawn(move || println!("{value}"))
}
```

## Reading the error

| First line | What is missing |
|---|---|
| `` `X` cannot be sent between threads safely`` | `X` is not `Send` |
| `` `X` cannot be shared between threads safely`` | `X` is not `Sync` |

The `X` of the first line is **the innermost type that is the cause.** The `note:`s below it show the way up from that type to the closure.

```text
error[E0277]: `Rc<String>` cannot be sent between threads safely
note: required because it appears within the type `Job`
note: required because it's used within this closure
note: required by a bound in `spawn`
```

Read from the bottom up, it says "`spawn` requires `Send` of the closure, the closure has a `Job`, and inside `Job` there is an `Rc<String>`". The place to fix is the type on the first line.

## Which way to fix

| The type that was caught | Change to |
|---|---|
| `Rc<T>` | `Arc<T>` |
| `RefCell<T>` | `Mutex<T>` or `RwLock<T>` |
| `Cell<i32>` | an atomic such as `AtomicI32` |
| There was no need to share | Give the value with `move`, or get the result back |

## unsafe impl

```rust
unsafe impl Send for Stats {}     // turns off the compiler's check
```

This one line removes the error. It does not make anything safe. It declares that **the author personally guarantees** "this type is safe between threads", and if that is wrong it is a data race. Unless the code is building a tool such as a lock or a channel itself, there is no occasion to write it.

## Reviewer's checkpoints

- **`unsafe impl Send`, `unsafe impl Sync`.** Is there a comment explaining why it is safe? If the explanation is "it would not compile", it is code whose types have to change.
- **A change that adds an `Rc`, `RefCell` or `Cell` field to a type that goes to a thread.** If the build breaks, that is as it should be. See that the broken place was not covered with `unsafe`.
- **A change that adds an `Rc` field to a public type.** The type quietly stops being `Send`. Code of users who gave that type to a thread breaks.
- **The bounds of a generic function that gives a value to a thread.** Is `T: Send + 'static` there?
- **Mixed combinations such as `Arc<RefCell<T>>` or `Rc<Mutex<T>>`.** The first cannot be sent to a thread, and the second pays a lock's cost for nothing on one thread. Both call for asking again what was intended.
