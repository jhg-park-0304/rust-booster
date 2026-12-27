## The one-line model

**A closure is a function with no name, bundled with the variables of the place where it was defined.**

```rust
let tax_rate = 10;
let with_tax = |price| price + price * tax_rate / 100;

with_tax(1000)   // 1100
```

`|price|` is the parameter list and what follows is the body. `tax_rate` is not a parameter, yet the body uses it. A closure taking something from its surroundings is called a **capture.**

| | `fn` | closure |
|---|---|---|
| Parameters | `(price: u32)` | `\|price\|` |
| Type annotations | required | inferred. Writing `\|price: u32\| -> u32` is allowed |
| Local variables around it | cannot be used (`E0434`) | can be used |
| What it is | an item, called by name | a value, kept in a variable and passed as an argument |

A body that is one expression needs no braces. Several statements are written as `|x| { ... }`.

## Why: hand over code to run later

Defining a closure does not run its body. The body runs **when the closure is called.** That lets you give another function some code that says "run this then, if you need it".

```rust
user_preference.unwrap_or_else(|| self.most_stocked())
```

`unwrap_or_else` does not call the closure when the value is `Some`. It calls it only for `None`. The closure captured `self`, which is why `self.most_stocked()` can be called from inside `unwrap_or_else`, a function that knows nothing about `self`.

This is where two similar-looking methods differ.

| Code | When `fallback()` runs |
|---|---|
| `value.unwrap_or(fallback())` | always. Arguments are evaluated before the call |
| `value.unwrap_or_else(\|\| fallback())` | only when `value` is `None` |

## Types are fixed at the first use

Closures are used in a narrow scope, so the compiler infers their types without annotations. The inferred type is one fixed type. A closure is not generic.

```rust
let show = |x| x;
let name = show(String::from("Ferris"));   // x becomes String here
let count = show(3);                       // E0308: expected `String`, found integer
```

Inference goes from top to bottom. When the body calls a method on a parameter, the type has to be known right there, and the call further down has not been seen yet. In that case, write the type.

```rust
let length = |text| text.len();          // E0282: type annotations needed
let length = |text: &str| text.len();    // OK
```

## The reviewer's checkpoints

- **What does it capture?** Look for names in the body that are not inside `|...|`. Those are where this closure is tied to the outside.
- **When does it run, and how many times?** Look at where it is called, not at the line that defines it. If the function it was given to never calls it, it never runs.
- **Is there a function call in the argument of `unwrap_or(...)`?** If the call is costly, writes a log or can fail, it should be `unwrap_or_else`. `ok_or(...)` and `ok_or_else(...)`, `or(...)` and `or_else(...)` are related the same way.
- **Is a closure needed here at all?** `|| fallback()` can be written as just `fallback`. A function name can go where a closure is expected, as in `unwrap_or_else(Vec::new)`.
