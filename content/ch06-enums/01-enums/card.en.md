## The one-line model

**An enum value is exactly one of its variants. The data inside can be taken out only after checking which variant it is.**

Where a struct is "A **and** B", an enum is "A **or** B".

## Definition

```rust
enum Shape {
    Circle(u32),                          // one value
    Rect { width: u32, height: u32 },     // named fields
    Dot,                                  // no data
}

let a = Shape::Circle(2);
let b = Shape::Rect { width: 2, height: 5 };
let c = Shape::Dot;
```

- Each variant can carry data of a **different kind and number**.
- `a`, `b` and `c` all have the same type, `Shape`. They fit in one array and one parameter.

## `match`

```rust
fn area(shape: &Shape) -> u32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
        Shape::Rect { width, height } => width * height,
        Shape::Dot => 0,
    }
}
```

- Arms are tried from the top, and **only the first arm that fits** runs.
- Names in a pattern (`radius`, `width`) receive the values inside the variant. Those names exist only inside that arm.
- A `match` is an expression. Every arm must produce a value of the same type.
- **It compiles only when every variant is handled.** Adding a variant to an enum turns every place that matches on it into a compile error.

## `match` and ownership

| Code | What names in the patterns receive | The original value after the `match` |
|---|---|---|
| `match value { ... }` | values. A `String` is moved | the parts taken out cannot be used |
| `match &value { ... }` | references | unchanged |

To only read, write `match &value`. When the parameter is already a `&Shape`, plain `match shape` does it.

## An enum is a type like any other

Everything done to a struct can be done to it.

```rust
#[derive(Debug, PartialEq)]
enum Light {
    Red,
    Green,
}

impl Light {
    fn next(&self) -> Light {
        match self {
            Light::Red => Light::Green,
            Light::Green => Light::Red,
        }
    }
}
```

Comparing with `==` requires deriving `PartialEq`. A `match` does not need it.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `enum Light { Red, Green }` | a type whose value is `Red` or `Green` |
| `Light::Red` | a variant. It creates that value |
| `Shape::Circle(2)` | creates a value of a variant that carries data |
| `match x { P => e, ... }` | `e` when `x` fits the pattern `P` |
| `Shape::Circle(r) => ...` | if it is a `Circle`, call the value inside `r` and run the right-hand side |
| `Shape::Rect { width, height } => ...` | if it is a `Rect`, take both fields out under the same names |

## Reviewer's checkpoints

- **Does the `match` take the value?** When a pattern in `match x` has a name receiving a `String` or a `Vec`, it is moved out of `x`. To only read, use `match &x`.
- **Is an enum split with `==` and `else`?** The `else` receives not only today's variants but every variant added later.
- **Is state expressed with several `bool`s or with strings?** With strings such as `"active"` and `"suspended"`, a typo compiles. With an enum the compiler catches it.
- **Is data that belongs in a variant kept outside it?** A value that only means something in one state goes inside that variant.
- **Is an arm's value a placeholder?** Check whether a `0` or an empty string put in to silence a compile error is really the right value.
