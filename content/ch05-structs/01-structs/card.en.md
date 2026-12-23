## The one-line model

**A struct is a bundle of named fields, and each field owns its value.**

Moving a struct takes all its fields along. A single field can also be moved out on its own, which leaves the struct with that field missing.

## Definition and instances

```rust
struct User {
    name: String,
    active: bool,
}

let user = User {
    name: String::from("ferris"),
    active: true,
};
println!("{}", user.name);
```

- Creating an instance requires a value for **every field**. There are no defaults.
- Fields can be written in a different order from the definition. They are matched by name.
- Whether something can change belongs to the **binding**, not to a field. With `let mut user` every field can change; with `let user` none can.

## Two shorthands

```rust
let port = 8080;
let base = Config { host: String::from("localhost"), port, verbose: false };
//                                                   ^^^^ same as port: port

let debug = Config { verbose: true, ..base };
//                                  ^^^^^^ the remaining fields come from base
```

`..base` looks like a copy, but **each field follows the same rule as an assignment**. A field of a `Copy` type is copied, and a field such as a `String` is moved. After the code above, `base.port` is usable and `base.host` is not.

## Give fields types that own their value

```rust
struct User {
    name: &str,     // compile error: a lifetime is required
}
```

Holding a reference in a field needs a notation called a lifetime, covered in chapter 10. Until then, use **types that own their value**, such as `String`. A struct like that can be passed and returned anywhere.

## Tuple structs

```rust
struct Meters(f64);
struct Seconds(f64);

let d = Meters(100.0);
println!("{}", d.0);
```

These are structs whose fields have no names. `Meters` and `Seconds` hold the same `f64` and are still **different types**, so passing one where the other is expected is a compile error. Use them to keep apart values that must not be mixed, such as units or IDs.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `struct User { name: String }` | defines a type `User` with a field `name` |
| `User { name: n, active: true }` | creates an instance. Every field is required |
| `user.name` | reads a field |
| `Config { port, ..base }` | `port` is short for `port: port`. The rest is moved or copied from `base` |
| `struct Meters(f64);` | a tuple struct. Read it with `m.0` |
| `struct Marker;` | a struct with no fields, called a unit-like struct |

## Reviewer's checkpoints

- **Is `base` used again after `..base`?** If a field taken from it is a `String` or a `Vec`, that field has been moved.
- **Is there a line that moves a single field out?** After `let name = user.name;` the whole `user` can no longer be used. To only read it, write `&user.name`.
- **Are values of the same type sitting side by side?** `fn f(a: f64, b: f64)` compiles when the arguments are passed in the wrong order. Separate types let the compiler tell them apart.
- **Does the whole struct need `let mut`?** A `mut` added to change one field makes every other field changeable as well.
- **What breaks when a field is added?** Every place that creates an instance becomes a compile error. Only the places using `..base` pass silently.
