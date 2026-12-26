## The one-line model

**A trait is a name for a promise: "this type has these methods".** A type keeps the promise with `impl Trait for Type`.

```rust
trait Summary {
    fn author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.author())
    }
}

impl Summary for Post {
    fn author(&self) -> String {
        format!("@{}", self.username)
    }
}
```

## Two kinds of method

| | How it looks in the trait | What an implementing type does |
|---|---|---|
| Required method | `fn author(&self) -> String;` ends in a semicolon | must write it. Leave it out and the code does not compile |
| Default method | `fn summarize(&self) -> String { ... }` has a body | if not written, the trait's body is used. If written, the type's body replaces it |

A default method may call other methods of the same trait. The `summarize` above calls `author`, so a type gets `summarize` by implementing `author` alone.

## Two kinds of `impl` block

| Code | What it may hold |
|---|---|
| `impl Post { ... }` | methods of this type alone. Anything goes |
| `impl Summary for Post { ... }` | only the methods in `Summary`. Any other method stops the compile |

## To call a trait's method

**The trait has to be in scope.** Even when the type implements the trait, a file that does not bring the trait in with `use` is told the method does not exist.

```rust
use shapes::Area;   // without this line, square.area() cannot be called
```

Standard traits used everywhere, such as `ToString`, `Clone`, `PartialEq` and `PartialOrd`, are always in scope. `Display` is called by `{}` on your behalf, so printing needs no `use`.

## Who may implement

**At least one** of the trait and the type has to belong to your crate.

| Trait | Type | May it be implemented? |
|---|---|---|
| yours | yours | yes |
| yours (`Describe`) | someone else's (`Vec<i32>`) | yes |
| someone else's (`Display`) | yours (`Money`) | yes |
| someone else's (`ToString`) | someone else's (`Vec<i32>`) | **no** |

Because of this rule there is only one "implementation of this trait for this type" in a program. Adding a crate never changes how another crate behaves.

## derive

```rust
#[derive(Debug, Clone, PartialEq, PartialOrd)]
struct Player {
    name: String,
    score: u32,
}
```

`derive` has rustc write the `impl` for you. What it writes is fixed.

| Trait | Used by | What the derived version does |
|---|---|---|
| `Debug` | `{:?}` | shows every field name and value |
| `Clone` | `.clone()` | clones the fields one by one |
| `PartialEq` | `==`, `!=` | equal when every field is equal |
| `PartialOrd` | `<`, `>` | compares the fields **from the top down**. The next field is looked at only when the first is equal |

Derive `PartialOrd` on an enum and **the variant written higher up is the smaller.**

`Display` (`{}`) cannot be derived. How a value is shown to a user differs for every type, so it is implemented by hand.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `trait Summary { ... }` | defines a promise called `Summary` |
| `impl Summary for Post { ... }` | this is how `Post` keeps `Summary` |
| `impl fmt::Display for Money` | how a `Money` is printed with `{}` |
| `fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result` | the method `Display` requires. Its shape is always the same |
| `write!(f, "{}", self.x)` | builds text as `println!` does and writes it into `f` |
| `{:02}` | pad to two digits, filling with 0 |

## The reviewer's checkpoints

- **Where does this method come from?** The type's own `impl`, an `impl` of a trait, or a trait's default body. The same `x.summarize()` runs a different body for different types.
- **What a default method leans on.** Look at which required methods the default body calls. A careless required method skews the result of the default method too.
- **Derived ordering.** What a derived `PartialOrd` means is the order the fields are written in. A change that reorders fields changes how things sort.
- **`Display` and `Debug`.** `{}` is text for users and `{:?}` is text for developers. Check for `{:?}` in a message that goes to a user.
- **Is the trait in a `use`?** Tell apart a "no method" error caused by a missing implementation from one caused by a trait that was not brought in.
