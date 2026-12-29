## One-line model

**A pattern is the shape of a value written down, and besides `match` it is used in nearly every place that gives a value a name.**

```rust
match event { Event::Key(c) => ... }         // match arm
let (low, high) = range;                     // let
if let Some(code) = coupon { ... }           // if let
while let Some(job) = jobs.pop() { ... }     // while let
for (i, name) in names.iter().enumerate()    // for
fn area(&(w, h): &(u32, u32)) -> u32         // function parameter
orders.iter().map(|(_, qty, price)| ...)     // closure parameter
```

The `x` of `let x = 5;` is a pattern too. It is the simplest one: "any value matches, and the value gets the name `x`". What chapter 6 taught with `match` applies unchanged in all of these places.

## What differs from place to place

The same pattern does different things "when it does not match", depending on where it stands.

| Place | When it does not match | Does the compiler check that every case is handled? |
|---|---|---|
| `match` | the next arm is tried | yes. A missing case is `E0004` |
| `if let` | goes to `else`. With no `else`, nothing happens | no |
| `while let` | the loop ends | no |
| `let`, `for`, parameters | a pattern that can fail to match is not allowed | next lesson |

## let: a different shape is a type error

```rust
let (low, high) = stats(&scores);     // E0308 if stats returns (u32, u32, u32)
```

A tuple with a different number of elements is not a run-time problem. It is a different type. Fill the places you do not use with `_`, or skip them with `..` (later lessons of this chapter).

## if let: chains and shadowed names

`if let`, `else if`, `else if let` and `else` can be mixed, and the conditions need not look at the same value. Only the first branch that matches, from the top, runs.

```rust
if let Some(code) = coupon { ... }
else if is_member { ... }
else if let Ok(age) = age { ... }     // age is a u8 only inside these braces
else { ... }
```

- The new `age` of `if let Ok(age) = age` is visible **only inside those braces**. Outside, `age` is still the `Result`.
- `if let` does not ask about "the other cases". When the enum gains a variant, a chain of `if let` compiles as before and the new variant passes through silently.
- In edition 2024 the conditions can be joined with `&&`, as in `if let Ok(age) = age && age >= 65` (a let chain). A name bound by a `let` can be used right away on the right of the `&&`. They cannot be joined with `||`.

## while let: the condition is computed again every time

```rust
while let Some(job) = jobs.pop() { ... }
```

Each time round, `jobs.pop()` is called again. Whatever the body put into `jobs` comes out on a later turn. Inside `for job in &jobs` the vector cannot be changed (`E0502`), so a loop "whose work grows as it goes" is written with `while let`.

## for and parameters

What follows `for` is a pattern, and so are the parameters of functions and closures.

```rust
for (i, (name, score)) in scores.iter().enumerate() { ... }

fn print_coordinates(&(x, y): &(i32, i32)) { ... }
```

The shape of the pattern has to be the shape of the value. `enumerate()` yields `(index, item)`, a tuple of two, and when `item` is itself a tuple it takes one more pair of parentheses.

A `&` in a pattern means "take the reference off and pull out the value inside". When that value is not `Copy`, it cannot be pulled out (`E0507`). Without the `&`, the names are bound as references.

| Pattern | Against a `&(String, u32)` | Type of `name` |
|---|---|---|
| `(name, minutes)` | works | `&String` |
| `&(name, minutes)` | `E0507` | tries to take the `String` out |
| `&(ref name, minutes)` | works | `&String` |

## Reviewer checkpoints

- **Is a variant missing from a chain of `if let`?** The compiler will not say. Where every variant has to be handled, `match` is the right tool.
- **Is an `if let` without `else` intended?** Check that "do nothing when it does not match" is in the requirements.
- **Does the condition of a `while let` produce a new value each time?** `while let Some(x) = v.iter().next()` makes a new iterator every time and only ever sees the first element. It never ends.
- **Does the `&` in a pattern take a value out, or only borrow?** In front of a value that is not `Copy`, leave the `&` out.
