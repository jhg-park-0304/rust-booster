## The model in one line

**A trait can leave two kinds of type open: an associated type, which the implementor sets to one thing, and a generic parameter, which the caller picks.**

```rust
trait Iterator {
    type Item;                                   // set to one thing when implemented
    fn next(&mut self) -> Option<Self::Item>;
}

trait From<T> {                                  // can be implemented once per T
    fn from(value: T) -> Self;
}
```

| | Associated type | Generic parameter |
|---|---|---|
| How often one type implements it | Once | Once per `T` |
| Type written at the call? | No need | Needed when ambiguous |
| Shape in a bound | `I: Iterator<Item = u32>` | `S: From<u32>` |
| Meaning | "The Item of this type is this" | "This type can be made from T" |

`String` implements `From<&str>`, `From<char>` and `From<Box<str>>`. Several can be true at once, so it is a generic parameter. The iterator of a `Vec<u8>` gives `u8` and nothing else, so it is an associated type.

## An operator is a trait method

```rust
trait Add<Rhs = Self> {
    type Output;
    fn add(self, rhs: Rhs) -> Self::Output;
}
```

This one definition has both. **What is added** (`Rhs`) can be several things, so it is a generic parameter. Once the left and the right are settled, **what comes out** (`Output`) is one thing, so it is an associated type.

`Rhs = Self` is a default type parameter. Left out, it is the type itself.

```rust
impl Add for Point { ... }                  // Point + Point
impl Add<Meters> for Millimeters { ... }    // Millimeters + Meters
```

| Symbol | Trait | Symbol | Trait |
|---|---|---|---|
| `a + b` | `Add` | `a += b` | `AddAssign` |
| `a - b` | `Sub` | `-a` | `Neg` |
| `a * b` | `Mul` | `a == b` | `PartialEq` |
| `a[i]` | `Index` | `*a` | `Deref` |

You cannot make new symbols. You implement the ones in `std::ops`. In the table only `a == b` lives in `std::cmp`.

## Four things to know

**1. The type on the left decides.** That `a + b` works does not mean `b + a` does. Implement it separately if needed.

**2. The operands move.** `add(self, rhs: Rhs)` takes them by value. Unless the type is `Copy`, `a` cannot be used after `a + b`. To keep it, implement `impl Add for &T`.

**3. `Add` and `AddAssign` are separate.** Implementing one does not create the other.

**4. In a generic function, `Output` goes in the bound too.** `T: Add` alone does not guarantee that the result is a `T`. Write `T: Add<Output = T>`.

## When to implement an operator

It fits types that behave like numbers: money, lengths, vectors, durations. For combinations that mean nothing, **leaving them out** is the design. `Day - Day` is a length of time, and there is no `Day + Day`.

If the reader has to look up "what does this `+` do?", a method with a name is better. `config.merged_with(overrides)` is clearer than `config + overrides`.

## Reviewer's checkpoints

- Does the trait have a generic parameter while there is only ever one implementation? With an associated type the callers would need no type annotations.
- Is `+` really an addition? Is I/O, or something that can fail, hidden behind an operator?
- Is arithmetic on a newtype done by taking `.0` out? What the type was protecting is lost right there.
- Was an operation with no meaning (`Won * Won`) implemented to silence an error?
- What happens when the integer overflows? `Won(self.0 + other.0)` follows the rules of the `u64` inside.
