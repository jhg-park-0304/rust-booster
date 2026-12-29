## The model in one line

**Where the code meets something rustc cannot see there is an `unsafe`, and where that `unsafe` is placed says who is responsible.**

| Written | Meaning | Who is responsible |
|---|---|---|
| `unsafe extern "C" { ... }` | The signatures below match the real ones | Whoever wrote the declaration |
| `unsafe { strlen(p) }` | The argument this time meets the condition | The caller |
| `unsafe trait T` | Implementing it has a condition to keep | The implementor |
| `unsafe impl T for X` | `X` meets that condition | Whoever wrote the impl |
| `#[unsafe(no_mangle)]` | This name clashes with no other symbol | Whoever chose the name |

## Calling functions of another language

```rust
unsafe extern "C" {
    safe fn abs(input: i32) -> i32;                  // declared fine for any argument
    fn strlen(text: *const c_char) -> usize;         // unsafe when not marked
}

println!("{}", abs(-3));
println!("{}", unsafe { strlen(c"rust".as_ptr()) });
```

`"C"` is the name of a way of calling functions (an ABI). rustc **does not compare** these signatures with the C side. A wrong one compiles and links, and becomes UB the moment it is called. Real projects do not write them by hand but use a tool that generates them from the C header (`bindgen`).

To pass a string, use `CStr`/`CString`, not `&str`, because a C string has no length and ends at a 0 byte.

```rust
let text = CString::new(name)?;          // Err if there is a 0 byte inside
unsafe { strlen(text.as_ptr()) }         // only while text is alive

let p = CString::new(name)?.as_ptr();    // wrong: the CString is dropped at the end of this line
```

## A function other languages can call

```rust
#[unsafe(no_mangle)]
pub extern "C" fn add_tax(cents: i64) -> i64 { ... }
```

`no_mangle` keeps the compiler from changing the function's name. A name that goes out as it is may clash with the same name in another library, which is why the attribute has an `unsafe`. The function itself is an ordinary safe function.

## Global variables

A `static` is a value that stays in one place for the whole program, and a `const` is a value made anew at each use.

With a `static mut`, both reading and writing are `unsafe`, because several threads touching it at once is a data race and UB. In edition 2024, **making a reference** to a `static mut` is an error. `println!("{COUNTER}")` runs into this too.

Most of the time a `static mut` is not needed.

| What goes in the global | Type to use |
|---|---|
| One number or flag | `static N: AtomicU32` |
| State that changes together | `static S: Mutex<State>` |
| A value made once and only read | `static C: LazyLock<Config>` |

## unsafe traits

A trait becomes `unsafe` when at least one of its methods has a **condition the compiler cannot check**. `Send` and `Sync` are the usual examples. They are added automatically when every field is `Send` or `Sync`, and not when there is a raw pointer, where an `unsafe impl` has to be written by hand.

## Unions

All fields use the same memory. Nothing records what is in it now, so writing is safe and reading is `unsafe`. Use one only to exchange data with C. Inside Rust, use an `enum`.

## Miri: a tool that finds UB by running the code

```text
rustup +nightly component add miri
cargo +nightly miri test
```

Miri runs the program step by step and points at the moment a rule is broken. It catches reads of freed memory, pointers out of range, data races and reads of memory that was never filled. Every UB message in the problems of this chapter is Miri's output.

Its limits are clear too. It sees **only the paths that ran**. It does not know about UB on a path no test takes, and it cannot look inside C functions. What Miri catches is certainly a bug, but its silence does not prove the code safe.

## Reviewer's checkpoints

- Is a `safe fn` in an `extern` block really safe for **every** argument? If it takes a pointer, almost never.
- Is the original behind a pointer passed to C alive until the call ends? Is there a `CString::new(..)?.as_ptr()` on one line?
- Is there a reason an atomic, a `Mutex` or a `LazyLock` cannot replace this `static mut`?
- Does an `unsafe impl Send` or `unsafe impl Sync` have its reason written down? "It would not compile without it" is not a reason.
- Do the tests of a module with `unsafe` also run under Miri in CI?
