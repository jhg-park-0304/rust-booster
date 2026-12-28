## The one-line model

**`*y` is `*(y.deref())`. A type that implements `Deref` can stand where a reference is used, and the compiler inserts calls to `deref` until the types match.**

## `*`: follow the address

A reference is an address, not a value. To compare it with a value, follow it with `*`.

```rust
let x = 5;
let y = &x;

assert_eq!(5, *y);   // OK
assert_eq!(5, y);    // E0277: can't compare `{integer}` with `&{integer}`
```

`*` works the same way on a `Box<T>`. Change the line to `let y = Box::new(x);` and `*y` is still `5`.

## The Deref trait

To use `*` on a type of your own, implement `Deref`.

```rust
use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}
```

| Part | Meaning |
|---|---|
| `type Target = T;` | what `*` gives |
| `fn deref(&self) -> &T` | returns a **reference** to the value inside |

`deref` returns a reference and not the value because of ownership. Returning the value would move the inner value out every time `*y` is written. So the compiler turns `*y` into `*(y.deref())`: `deref` gets a reference, and the ordinary `*` follows it.

Without `Deref`, `*y` is `E0614` (cannot be dereferenced).

## Deref coercion

A reference to a type that implements `Deref` **turns into a reference to its `Target` automatically** when it is passed as an argument to a function or a method.

```rust
fn hello(name: &str) { ... }

let m = MyBox::new(String::from("Rust"));
hello(&m);            // &MyBox<String> -> &String -> &str
```

| Step | Whose `Deref` |
|---|---|
| `&MyBox<String>` → `&String` | that of `MyBox<T>`. `Target = T` |
| `&String` → `&str` | that of the standard library's `String`. `Target = str` |

Without deref coercion this would have to be written `hello(&(*m)[..])`. How many calls to insert is settled at compile time, so there is no cost at run time.

The `.` of a method call does the same. `m.len()` follows `deref` to find `String`'s `len` when `MyBox` has no `len`.

## Three rules, by mutability

| What you have | What it can turn into | Trait needed |
|---|---|---|
| `&T` | `&U` | `T: Deref<Target = U>` |
| `&mut T` | `&mut U` | `T: DerefMut<Target = U>` |
| `&mut T` | `&U` | `T: Deref<Target = U>` |
| `&T` | `&mut U` | **none. It never happens** |

Going down from `&mut` to `&` is possible and the reverse is not. Having a `&T` means other `&T`s may exist, and making a `&mut` out of it would break the borrowing rules.

## Reviewer's checkpoints

- **Functions whose parameter type is `&String`, `&Vec<T>` or `&Box<T>`.** Taking `&str`, `&[T]` or `&T` accepts more callers with the same body. A `String`, a `Box<String>` and an `Rc<String>` all pass as `&str`.
- **`&*x`, `&(*x)[..]` or `x.as_ref()` written in an argument position.** `&x` is usually enough.
- **Remember that the compiler inserts `deref`.** There are calls the code does not show. If `deref` does something expensive or something that can fail, it is hard to find where that call happens.
- **`Deref` implemented on a type that is not a smart pointer.** Every method of `Target` becomes usable as if it were a method of that type. For a type that wraps a validated value, what was hidden is exposed again. The standard library docs say to implement it only when the value behaves transparently like its `Target`, `deref` is cheap, and users will not be surprised.
