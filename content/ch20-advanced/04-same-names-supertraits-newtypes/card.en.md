## The model in one line

**When several things share a name, the type's own comes first, and among traits there is no order, so you have to choose.**

```rust
person.fly();                        // Human's own fly
Pilot::fly(&person);                 // chooses the trait
<Human as Pilot>::fly(&person);      // chooses both the type and the trait
```

## How much has to be written

| Situation | Does the short form work? |
|---|---|
| The type has its own method | Yes. Its own is called |
| Only one trait has the name | Yes |
| Two traits have the name | `E0034`. Choose with `Trait::method(&x)` |
| A function without `self`, called by the trait's name | `E0790`. Write `<Type as Trait>::function()` |

`<Type as Trait>::name(...)` is called **fully qualified syntax**. It is the longest form and always works. The shorter ones are abbreviations for when rustc can fill in the blanks.

Inside a generic function only what the bound names is visible. With `T: Animal`, `T::baby_name()` is the one from `Animal`. If the actual type has its own function of the same name, that one is not called.

## Supertraits: "only for types that also implement this"

```rust
trait OutlinePrint: fmt::Display {
    fn outline_print(&self) {
        let text = self.to_string();      // allowed, since there is a Display
        ...
    }
}
```

What follows the `:` is not inherited but **required**. Write `impl OutlinePrint` for a type without `Display` and that line is `E0277`, even if nothing is ever called.

What is required can be used: in the default implementation, in a function with `T: OutlinePrint`, and through a `&dyn OutlinePrint`.

Examples in the standard library: `trait Error: Debug + Display`, `trait Copy: Clone`, `trait Eq: PartialEq`, `trait FnMut: FnOnce`.

## Newtype: someone else's trait on someone else's type

If the trait and the type are **both** someone else's, you cannot implement it (the orphan rule, `E0117`).

| Trait | Type | |
|---|---|---|
| mine | someone else's | Allowed. `impl Report for i32` |
| someone else's | mine | Allowed. `impl Display for Point` |
| someone else's | someone else's | Not allowed. `impl Display for Vec<String>` |

Wrap it in a tuple struct with one field and the type becomes yours.

```rust
struct Tags(Vec<String>);
impl fmt::Display for Tags { ... self.0.join(", ") ... }
```

There is no cost at run time. The price is that the methods of the inner type are out of sight. Pass on the ones you need, or implement `Deref` if everything really has to be open.

If you would rather not wrap, you can go the other way and make **the trait yours**. Implement `trait Joined { fn joined(&self) -> String; }` for `Vec<String>` and `tags.joined()` works. For adding one method this is simpler. When someone else's trait is a must, as with `{tags}`, it takes a newtype.

## Reviewer's checkpoints

- Does a method added to `impl Type` have the same name as a trait method already in use? The callers silently switch to the new one.
- Does one name do different things? Renaming beats marking calls with `<A as B>::`.
- Is the supertrait really needed? Requiring a trait the default implementation does not use only shrinks the set of types that can implement it.
- Does a newtype have a `Deref` that opens every method? If it had a condition to protect, see whether a way around it was opened as well.
