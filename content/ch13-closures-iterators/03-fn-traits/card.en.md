## The one-line model

**What a closure's body does with the values it captured decides how many times the closure can be called.**

| What the body does with a captured value | Traits it implements | How many calls |
|---|---|---|
| moves it out of the closure | `FnOnce` | one |
| changes it | `FnMut`, `FnOnce` | many |
| only reads it, or captures nothing | `Fn`, `FnMut`, `FnOnce` | many |

The three traits are nested. A closure that is `Fn` is also `FnMut`, and one that is `FnMut` is also `FnOnce`. **Every closure is `FnOnce`,** because any closure can be called once.

The compiler looks at the body and implements the fitting traits by itself. Where you write them is on the side that **receives** a closure.

## Moving a value out

```rust
let name = String::from("Ferris");
let take_name = move || name;    // the body returns name = moves it out

let first = take_name();         // name has left the closure
let second = take_name();        // E0382: the closure has nothing more to give
```

This is easy to mix up with the `move` keyword. The two point in opposite directions.

| | Meaning | Effect on the number of calls |
|---|---|---|
| the `move` keyword | a value goes **into** the closure | none |
| the body moves a value | a value goes **out of** the closure | only `FnOnce` |

`move || println!("{list:?}")` has `move`, and its body only reads, so it is `Fn`. It can be called any number of times.

## The bound on the receiving side: how will I call this closure?

```rust
fn repeat(times: u32, mut action: impl FnMut()) {
    for _ in 0..times {
        action();
    }
}
```

| Bound on the parameter | What the function promises | Closures that can be passed |
|---|---|---|
| `impl FnOnce()` | to call it at most once | every closure |
| `impl FnMut()` | that it may call it many times | closures that move nothing out |
| `impl Fn()` | to call it many times, assuming a call changes no state | closures that only read |

Going up the table, the function can do less and can accept more closures. The standard library asks for no more than it needs.

| Method | Bound | Why |
|---|---|---|
| `Option::unwrap_or_else` | `FnOnce() -> T` | calls it at most once |
| `slice::sort_by_key` | `FnMut(&T) -> K` | calls it for every item |

Calling something received as `FnMut` needs `mut` on the parameter: `mut action: impl FnMut()`.

## Reading the errors

| Error | What happened |
|---|---|
| `E0507` cannot move out of `x`, a captured variable in an `FnMut` closure | a closure that moves a value out was passed where it is called many times |
| `E0594`, `E0596` ... a captured variable in a `Fn` closure | a closure that changes a value was passed where `Fn` is required |
| `E0382` use of moved value (the closure's name) | an `FnOnce` closure was called twice |

## The reviewer's checkpoints

- **Is the bound narrower than needed?** A function that calls once and requires `Fn` shrinks what callers can pass. `FnOnce` for one call, `FnMut` for many, `Fn` only when there is a reason state must not change.
- **A place where `E0507` was removed with `clone()`.** A copy now happens every time the closure is called. Check that this is what was meant.
- **A comment that mixes up `move` and `FnOnce`.** `move` does not change the number of calls.
- **A closure that relies on how often it is called.** How many times `sort_by_key` calls its closure is not specified. Be suspicious of code that uses a number counted in there as a result.
