## The one-line model

**Variables are immutable by default. Only a value that changes gets `mut`, as a marker that says "this one changes".**

That pays off for the reader. A variable without `mut` keeps the value from its declaration line to the end, so there is nothing to track again.

## `let` and `mut`

```rust
let x = 5;          // immutable. x = 6 is a compile error
let mut y = 5;      // mutable
y = 6;              // allowed
y += 1;             // allowed
```

What `mut` permits is changing the **value**. The type is fixed at the declaration and never changes.

## Shadowing: a new variable with the same name

Writing `let` again creates a **new variable** under the same name. The earlier one is hidden, not changed.

```rust
let input = "42";              // &str
let input = input.len();       // usize. A new variable, so the type may differ
```

It differs from mutation in two ways.

| | Assigning to a `mut` | Shadowing |
|---|---|---|
| Type | cannot change | can change |
| Reach | one variable keeps changing | hides only inside that scope. After `}` the earlier variable is visible again |

## `const`

```rust
const MAX_RETRIES: u32 = 3;
```

The type is mandatory, and only **a value computed at compile time** is allowed. A value decided at run time goes in a `let`.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `fn main() { ... }` | the function where the program starts |
| `let x = 5;` | an immutable variable. The compiler infers the type |
| `let x: u32 = 5;` | a declaration with the type written out |
| `let mut x = 5;` | a mutable variable |
| `println!("{x}")` | prints the variable `x`. The `!` marks a macro |
| `println!("{} {}", a, b)` | each `{}` takes the next value in order |
| `{ ... }` | a block. It opens a new scope |

## Reviewer's checkpoints

- **When you see `mut`, find where it changes.** The further that line is from the declaration, the harder the code is to read. A `mut` that never changes gets a warning from rustc.
- **Be suspicious of `let x = x + ...` inside a loop.** It is shadowing, so the outer `x` stays as it was. If the code meant to accumulate, that is a bug.
- **Does one name keep changing its meaning?** Shadowing reads well for "steps that refine the same value". The same name on an unrelated value misleads the reader.
- **Is a finished value still mutable?** Then any later line may change it.
