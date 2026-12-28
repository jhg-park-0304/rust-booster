## One-line model

**A closure given to `thread::spawn` cannot carry anything borrowed, because the compiler does not know when the new thread will end. Either hand the values over with `move`, or guarantee with `thread::scope` that "the thread ends before this block does".**

## Why it cannot borrow

```rust
let names = vec![String::from("kim"), String::from("lee")];

let handle = thread::spawn(|| {
    println!("{}", names.len());      // E0373: closure may outlive the current function
});
```

By default the closure borrows `names` with `&` (chapter 13). But the new thread may still be running after the function that owns `names` has ended. It would then point at a value that is gone.

The signature of `spawn` rules this out.

```rust
pub fn spawn<F, T>(f: F) -> JoinHandle<T>
where
    F: FnOnce() -> T + Send + 'static,
```

The `'static` on the closure means "it borrows nothing, or only things that live until the program ends". The compiler does not look at whether `join` is called right below. It looks only at the signature.

## move

`move ||` takes **every variable the closure uses into the closure.** What becomes of the original variable depends on what was taken.

| What was taken | The original variable |
|---|---|
| A value such as a `Vec` or a `String` | Moved. Using it afterwards is `E0382` |
| A `Copy` value such as an `i32` or a `bool` | Copied. The two sides have separate values |
| A `&T` | The reference was copied. What is borrowed is still borrowed, so `'static` is not met |

## To use it on both sides

| Way | When it fits |
|---|---|
| Take out just the value needed beforehand. `let n = names.len();` | One side needs only a small value |
| Hand over a copy. `let copy = names.clone();` | The copy is cheap |
| Lend it with `thread::scope` | The thread may end inside this function |
| Share ownership with `Arc` (16.3) | The thread has to outlive this function |

## thread::scope

```rust
let names = vec![String::from("kim"), String::from("lee")];

thread::scope(|s| {
    s.spawn(|| println!("{}", names.len()));        // borrowing is allowed
    s.spawn(|| println!("{:?}", names.first()));
});                                                 // both threads are waited for here

println!("{}", names.len());                        // names is untouched
```

When its block ends, `thread::scope` **joins every thread made inside it.** So the compiler knows that "the threads do not outlive `names`", and allows the borrow. Neither `move` nor `clone` is needed.

The borrow rules apply as always. Several threads reading the same value is fine, and two threads taking the same value by `&mut` is `E0499`. **The compiler rules out data races with the rules of chapter 4.**

## Reviewer checkpoints

- **A diff that made `E0373` go away with the one word `move`.** Look at what went over to the thread: whether main needs that value again, and whether a large value went over for no reason.
- **A `Copy` value changed inside a `move` closure.** What the thread changed is a copy. The variable outside is as it was. "The thread incremented the counter and it does not show" is a bug of this shape.
- **Large data that is `clone()`d for each thread.** Eight threads copy the same `Vec` eight times. If they only read, lend it with `thread::scope` or share it with `Arc`.
- **A `move` inside a loop.** The same value cannot be moved twice. Look at what is made anew and handed over on each iteration.
- **Code that uses `Arc` and `clone` where `thread::scope` would do.** If the threads end inside the function, a scope is simpler and has neither copies nor counts.
- **When a scope returns.** A scope does not return until every thread inside has ended. Make a thread that never ends inside a scope, and that function never ends either.
