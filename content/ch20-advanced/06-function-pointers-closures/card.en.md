## The model in one line

**`fn` is a type that holds one code address, and `Fn` is a trait implemented by things that can be called.**

```rust
fn a(f: fn(i32) -> i32)            // a type. Only functions, and closures that capture nothing
fn b(f: impl Fn(i32) -> i32)       // a trait. Functions, and closures that capture too
```

| | `fn(i32) -> i32` | `impl Fn(i32) -> i32` | `Box<dyn Fn(i32) -> i32>` |
|---|---|---|---|
| A closure that captures | No | Yes | Yes |
| Several kinds in one `Vec` | Yes | No | Yes |
| Heap | Not used | Not used | Used when something is captured |
| `Copy` | Yes | Depends on the closure | No |

**For receiving, the `impl Fn` family is the default.** A `fn` implements `Fn`, `FnMut` and `FnOnce`, so nothing is lost. The `fn` type is for passing a callback to a C function, or for a table of functions without state.

## Passing a name as a function

A name that can be called goes straight in the place of a closure.

```rust
.map(ToString::to_string)      // .map(|x| x.to_string())
.map(Status::Value)            // .map(|n| Status::Value(n))   a variant that holds a value
.map(Meters)                   // .map(|n| Meters(n))          a tuple struct
.filter_map(Result::ok)
```

The types have to match exactly. A method call inside a closure dereferences automatically, and passing the name does not. Pass `str::len` to an iterator that gives `&&str` and it is an error.

## Calling a function kept in a field

```rust
(button.on_click)(label);      // the function in the field
button.on_click(label);        // looks for a method. E0599 if there is none
```

## Returning a closure

Each closure has its own type, and that type has no name. So the return type is written with a trait.

```rust
fn plus(amount: i32) -> impl Fn(i32) -> i32 {
    move |x| x + amount
}
```

`impl Trait` means "it is **one** type, and I will not say its name". Two rules come out of that one line.

- The `if` and the `else` of one function cannot return different closures.
- Two functions that both say `impl Fn(i32) -> i32` still have different types. They cannot be mixed in one array.

When several kinds have to be handled as one, it is `Box<dyn Fn(i32) -> i32>`.

| Situation | Return type |
|---|---|
| Always the same closure | `impl Fn(..)` |
| A different closure per condition | `Box<dyn Fn(..)>`, or move the condition into the closure |
| One of several functions that capture nothing | `fn(..)` |

## Reviewer's checkpoints

- Is a parameter `fn(..)` while there may be a reason to pass a closure one day? Change it to `impl Fn(..)` and existing calls keep working.
- Does a function return `Box<dyn Fn>` with only one closure in it? With `impl Fn` the allocation and the indirect call are gone.
- Are the kinds of work fixed, and yet returned as closures? An `enum` with a method gives you `Debug`, comparison and the exhaustiveness check.
- Where a function is picked by name, what happens to an unknown name? Does a `_ =>` quietly pick a default?
