## One-line model

**Generics settle which implementation to call at compile time (static dispatch), and a trait object looks it up at run time in a table the value carries with it (dynamic dispatch).**

```rust
fn show_static<T: Draw>(item: &T) { item.draw(); }   // one function is made per T
fn show_dynamic(item: &dyn Draw)  { item.draw(); }   // one function. The address to call is read at run time
```

## A trait object's pointer is two words

A `&Button` is one address. A `&dyn Draw` and a `Box<dyn Draw>` are **two.**

```text
&dyn Draw
┌──────────┬──────────┐
│ data     │ vtable   │
└────┬─────┴────┬─────┘
     │          └──> the Draw table of Button: [drop, size, align, draw]
     └──> Button { label: "OK" }
```

A vtable is a table recording "where is this type's `draw`?", and the compiler makes one for each pair of type and trait. `item.draw()` reads the address of `draw` from the table and goes there. The type information was erased, but the table travels with the value, so the right implementation runs.

| | static dispatch (`T: Draw`, `impl Draw`) | dynamic dispatch (`dyn Draw`) |
|---|---|---|
| the function to call | fixed at compile time | read from the vtable at run time |
| code produced | one copy per type used (monomorphization) | one copy |
| optimizations such as inlining | possible | not across the call |
| mixing different types | cannot | can |
| binary size | grows with the number of types | does not grow |

The difference for one call is about one more address read. In a method that does I/O or heavy computation it does not show, and in a loop calling a very small method millions of times, the missing inlining is what makes a difference. "`dyn` is slow" is not something to write without a measurement.

## `dyn Trait` has no known size

The value standing where `dyn Draw` is may be a `Button` or a `SelectBox`, so its size is not fixed. That is why it cannot be handled by value.

| Where it is used | Result |
|---|---|
| `fn show(item: dyn Draw)` | `E0277`. The size is not known |
| `fn show(item: &dyn Draw)`, `Box<dyn Draw>` | works. A pointer has a fixed size |
| `fn make() -> impl Draw` | works. But it can return **only one type** |
| `fn make() -> Box<dyn Draw>` | works. It can return different types chosen at run time |

## Traits that cannot be dyn

Only "methods that can be called without knowing the type" can go into a vtable. A trait with a method that is not like that cannot be used as `dyn` (`E0038`). This rule is called dyn compatibility.

| What the trait has | Why it does not work |
|---|---|
| `fn clone(&self) -> Self` | the caller does not know the type and size of the value coming back |
| `fn put<T>(&mut self, value: T)` | each `T` needs a different function and the table has one slot |
| `fn new() -> Self` (no `self`) | there is no value that brought a table |

Putting `where Self: Sized` on such a method means "this method is not used on trait objects", and the trait can be used as `dyn` again. The standard library's `Clone` is a trait that cannot be dyn either, so `Box<dyn Clone>` is `E0038`.

## Reviewer's checkpoints

- **Is `impl Trait` enough?** When a function always returns one type, `-> impl Trait` does the same job with no `Box` and no vtable. When it has to return two or more types, it is `Box<dyn Trait>`.
- **Is the parameter a `Box<dyn Trait>` or a `&dyn Trait`?** If the value is not kept, it is `&dyn Trait`.
- **Code passing a `&Box<dyn Trait>`.** A `Box<dyn Draw>` does not implement `Draw`. Passing it to a function that takes `T: Draw` is `E0277`. Borrow the value inside with `boxed.as_ref()` or `&*boxed` and pass that.
- **A change adding a method to a public trait.** Adding a method that returns `Self`, or a generic method, breaks all the code that used the trait as `dyn`.
- **A change justified by performance.** Turning `dyn` into generics takes away the ability to mix different types. See whether there is a measured figure, and whether mixing really is not needed.
