## One-line model

**Rust has no classes and no inheritance. Data lives in a `struct` or `enum`, behavior in an `impl`, what is hidden in whether `pub` is there, and shared behavior in a trait.**

```rust
pub struct AveragedCollection {
    list: Vec<i32>,      // private. Out of reach outside this module
    average: f64,        // private
}

impl AveragedCollection {
    pub fn add(&mut self, value: i32) { /* changes list and average together */ }
    pub fn average(&self) -> f64 { self.average }
}
```

## Finding the three parts of object orientation in Rust

| In object orientation | In Rust | What differs |
|---|---|---|
| objects: data and behavior together | `struct`/`enum` + `impl` | the same |
| encapsulation: hiding the inside | fields and methods are private by default. Only what has `pub` is public | the boundary is the **module**, not the class |
| inheritance: taking over a parent's code | none. Behavior is shared through a trait's default methods | **fields are not inherited** |
| polymorphism: handling several types as one | generics + trait bounds, or trait objects | it is not done by putting a child where a parent type is expected |

## Encapsulation: what a private field protects

`AveragedCollection` has a promise to keep: **`average` is always the average of `list`.** Such a promise is called an invariant.

| The field is | Code that can change the value | The invariant |
|---|---|---|
| private | only the methods in this module | holds as long as those methods are right |
| `pub` | the whole program | breaks when any one place changes `list` alone. The compiler says nothing |

With even one private field, code outside the module cannot build the value with a struct literal either (`E0451`). The ways a value comes into being narrow down to one function such as `new`, and that function does the checking.

The boundary is the module. Code in the same module reads and writes private fields freely. That is why privacy does not show in an example that sits in one file, and takes effect the moment the code is split with `mod`.

## What is there instead of inheritance

Inheritance is used for two reasons. Rust solves them separately.

| Reason for inheritance | Rust's tool |
|---|---|
| not writing the code again | a trait's default methods. An implementing type overrides one if it wants |
| putting a child where a parent goes | generics + trait bounds, trait objects (18.2) |

A default method can call **only the other methods of its own trait.** It does not know what type `self` is, so it cannot reach a field such as `self.name` (`E0609`). A value it needs is asked for through a method such as `fn name(&self) -> &str`.

Putting a struct inside another as a field is "containing", not "inheriting". Even when `Dog` has `animal: Animal`, a `&Dog` does not go where a `&Animal` is expected (`E0308`). It has to be written `&dog.animal`.

## Reviewer's checkpoints

- **Ask at every `pub` field.** Does this value have to agree with another field, or stay within a range? If so, keep it private and let only methods change it.
- **A getter that returns `&mut`.** `fn items_mut(&mut self) -> &mut Vec<T>` is the same as making the field `pub`. The effect of private is gone.
- **The methods a default method calls.** When a type overrides one of them, the result of the default method changes too. Which implementation runs is decided by the type of the value.
- **An implementation that overrides a default method.** Check that the override has not dropped something the default did (a format, a check).
- **A type that holds a "parent struct" as a field.** See whether it imitates inheritance or really is containment. If shared behavior is what was needed, a trait is right.
