## The model in one line

**Wrapping in a `struct` makes a new type; `type` gives another name. `!` is the type of an expression that never comes back, and a type of unknown size lives only behind a pointer.**

## Newtypes and aliases

```rust
struct UserId(u64);       // a new type. Mixes with neither u64 nor OrderId
type UserId = u64;        // another name. It is u64 itself
```

| | Newtype | Alias |
|---|---|---|
| Mixed with another id | `E0308` | Compiles as it is |
| Implementing a trait separately | Works | The same as implementing it for the original type |
| Methods of the inner type | You open them yourself | All available |
| Proper place | Values that mean different things, or have a condition to keep | A long type that keeps coming back |

**An alias protects nothing.** An `i32` that goes by the name `Kilometers` is freely added to an `i32`.

Aliases are good in two places.

```rust
type Thunk = Box<dyn Fn() + Send + 'static>;
type Result<T> = std::result::Result<T, std::io::Error>;    // this is what std::io::Result<T> is
```

A newtype is also for hiding the inside. Keep the field private and a fixed function is the only way to make one, so "there is a value of this type" comes to mean "it passed the check".

## `!`: it does not come back

`!`, the never type, is a type with no values at all. It is the type of `return`, `break`, `continue`, `panic!()`, `todo!()`, `process::exit()`, and a `loop` without a `break`.

```rust
let guess: u32 = match text.parse() {
    Ok(n) => n,               // u32
    Err(_) => continue,       // !  ->  can stand where a u32 goes
};
```

Reaching it never produces a value, so `!` fits in the place of any type. `()` is different. It does come back but has nothing to give, so it cannot stand where a `u32` goes.

```text
Err(e) => { eprintln!("{e}"); }                     // ()  ->  E0308
Err(e) => { eprintln!("{e}"); process::exit(2); }   // !   ->  works
```

As a return type it is a promise that "this function does not come back". The main loop of a server, or a function that prints an error and quits, is `-> !`.

## Types of unknown size

`str`, `[T]` and `dyn Trait` differ in size from value to value, so their size is not known at compile time. A value of such a type cannot be put in a variable or passed as an argument directly. It is **always behind a pointer**, as in `&str`, `Box<dyn Fn()>` or `Rc<str>`.

The pointer is then two words. Along with the address it carries a length (`str`, `[T]`) or a vtable (`dyn Trait`).

Types of known size get the `Sized` trait automatically. And every generic parameter has a **hidden** `Sized` bound.

```rust
fn show<T: Display>(t: &T)             // really T: Display + Sized. Does not take a str
fn show<T: Display + ?Sized>(t: &T)    // removes the hidden bound. str, [u8] and dyn Display work too
```

With `?Sized` the body cannot handle a `T` by value, only through a pointer such as `&T` or `Box<T>`.

## Reviewer's checkpoints

- Is `type` used for ids, money or units? If the values must not be mixed, it has to be a newtype.
- Are there two or more arguments of the same type in a row (`fn cancel(u64, u64)`)? Called in the wrong order, it still compiles.
- Is the field of a newtype `pub`? Then anyone can make one without the check.
- Does an alias hide something that matters? `type Shared = Arc<Mutex<State>>` is handy, but what `clone()` does has vanished from the name.
- Is there a `todo!()` or `unimplemented!()` left? The types fit, so the compiler says nothing.
- Does a generic function that only borrows refuse `&str`, so that callers build a `&String` for it?
