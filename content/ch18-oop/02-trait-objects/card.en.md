## One-line model

**`dyn Draw` is "a value of some type that implements `Draw`". What the type is gets erased, and only the fact that the methods of `Draw` can be called remains.**

```rust
trait Draw {
    fn draw(&self) -> String;
}

let components: Vec<Box<dyn Draw>> = vec![
    Box::new(Button { .. }),       // a Box<Button> becomes a Box<dyn Draw>
    Box::new(SelectBox { .. }),    // a Box<SelectBox> becomes a Box<dyn Draw> too
];
```

Such a value is called a trait object.

## Why it is needed

The elements of a `Vec<T>` must all be the same type. `Button` and `SelectBox` are different types, so they cannot go into one `Vec` (`E0308`). With the tools learned so far there were two answers.

| Way | Mixing in one `Vec` | To add a new kind |
|---|---|---|
| `enum Component { Button(..), SelectBox(..) }` | works | change the enum. Only the crate that owns the enum can |
| `struct Screen<T: Draw> { components: Vec<T> }` | **does not work.** `T` is fixed to one type | |
| `Vec<Box<dyn Draw>>` | works | just implement `Draw`. Another crate can too |

A trait object is the answer to "when this code is written, it is not known what kinds will come". A GUI library that has to accept components its users make is such a case.

## The shapes it takes

`dyn Draw` is a type whose size is not known, so it cannot sit in a variable on its own and always goes behind a pointer.

| Type | Meaning |
|---|---|
| `Box<dyn Draw>` | owns it. It is on the heap |
| `&dyn Draw` | borrows it. The original value may be anywhere |
| `&mut dyn Draw` | borrows it for changing |
| `Rc<dyn Draw>`, `Arc<dyn Draw>` | several owners |

The conversion from `Box<Button>` to `Box<dyn Draw>` happens automatically **where the type is written down**: a type annotation on a variable, a function's parameter or return type, a struct's field. Where no type is written, it does not happen. `vec![Box::new(Button { .. }), Box::new(SelectBox { .. })]` looks at the first element and settles on `Vec<Box<Button>>`.

## The price of erasing the type

| What is gained | What is given up |
|---|---|
| different types go into one collection | the original type's fields and its own methods are out of reach (`E0599`) |
| adding a new type needs no change in the receiving code | which method a call runs is decided at run time (the later part of 18.2) |

All that can be done with a `Box<dyn Draw>` is to call the methods written in `Draw`. A `click` that only `Button` has cannot be called. Behavior that is needed has to be in the trait.

It resembles duck typing, but the check happens at a different time. Trying to put in a `String`, which does not implement `Draw`, is stopped with `E0277` at compile time, not at run time.

## Reviewer's checkpoints

- **Is `dyn` needed?** If the elements are all one type, `Vec<T>` is enough. If the kinds are fixed and never leave this crate, an enum is simpler.
- **Is there a type annotation?** For a `Vec<Box<dyn Trait>>` the type has to be written somewhere. When `E0308` says "expected `Button`, found `SelectBox`", the annotation is missing.
- **Code that wants behavior the trait does not have.** On seeing code that tries to get the original type back from a trait object (comparing a name string, downcasting), ask whether that behavior should be a method of the trait.
- **`Box` or `&`?** Taking a value over to keep it means `Box<dyn Trait>`, and using it briefly and giving it back means `&dyn Trait`. A function that only borrows yet demands a `Box` makes its callers allocate for nothing.
- **Default methods.** Called through a trait object, the implementation a type overrode still runs. For a type that did not override it, the default runs.
