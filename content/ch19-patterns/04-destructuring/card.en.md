## One-line model

**A destructuring pattern repeats the shape used to build a value and gives each piece a name. Whether a piece is moved or borrowed is decided not by the pattern but by the value it is matched against.**

```rust
let p = Point { x: 0, y: 7 };          // building
let Point { x, y } = p;                // taking apart. The same shape
```

## Syntax by shape

| Value | Pattern | Names bound |
|---|---|---|
| struct | `Point { x, y }` | `x`, `y`: variables named like the fields |
| struct, renaming | `Point { x: a, y: b }` | `a`, `b` |
| struct, part compared | `Point { x, y: 0 }` | `x`. `y` is only compared with 0 |
| tuple, tuple struct | `(a, b)`, `Celsius(d)` | by position |
| unit variant | `Command::Quit` | none |
| tuple-like variant | `Command::Write(text)` | `text` |
| struct-like variant | `Command::Move { dx, dy }` | `dx`, `dy` |
| nested | `Command::Paint(Color::Rgb(r, g, b))` | `r`, `g`, `b` |

In `field: something`, what stands right of the colon is **another pattern**. A name binds, a literal compares, and the pattern of another struct or enum goes one level deeper. That is how a nested value is taken apart by a single pattern.

A field name that does not exist is `E0026`, and a wrong count in a tuple-like shape is `E0023`. Both are compile-time errors.

## Moved or borrowed

The same pattern, `Ticket { id, title, .. }`, does different things depending on the value it is matched against.

| Matched against | Type of `title` | The original value |
|---|---|---|
| `ticket` (a value) | `String` | `title` has been **moved out**. Using `ticket.title` is `E0382` |
| `&ticket` | `&String` | untouched |
| `&mut ticket` | `&mut String` | can be changed through the name |

- Matching a value moves the pieces that are not `Copy`. Fields that were not moved can still be used (a partial move), but the value as a whole cannot.
- When a reference meets a pattern without a `&`, Rust follows the reference and binds the names as references. `match self`, `for x in &items` and `if let Some(v) = map.get_mut(k)` are all read by this rule.
- Taking the reference off with `*` and matching by value tries to move the pieces, and nothing can be moved out of a borrowed value (`E0507`).

```rust
match *item { Item::Book { title, .. } => ... }    // E0507
match item  { Item::Book { title, .. } => ... }    // title: &String
```

## Edition 2024: no `mut` or `ref` inside a borrowing pattern

While a reference is being matched against a pattern without a `&`, a name cannot be prefixed with `mut` or `ref`.

```rust
for (name, mut count) in &stock { ... }
// error: cannot mutably bind by value within an implicitly-borrowing pattern
```

In edition 2021 this compiled, and `count` was a **copy** with no tie to the original. It looks as if it changes the original and does not, which is why 2024 forbids it.

## Reviewer checkpoints

- **Does the `match` look at a value or at a reference?** `match x` and `match &x` can have identical arms and different ownership. Check whether `x` is used afterwards.
- **`Some(n)` checks only "there is one".** Whether the value inside is negative or empty is not something the pattern asks.
- **The order of arms that hold literals.** `Point { x, y: 0 }` and `Point { x: 0, y }` overlap at `(0, 0)`. The upper one wins.
- **Is a name bound as `&mut` used with a `*`?** `*hp -= damage` changes the original. Code that changes a copy differs by one character.
