## The one-line model

**A bound is a condition attached to a type blank.** The body may do only what the bound lists, and a caller may put in only a type that meets the bound.

```rust
fn largest<T: PartialOrd>(list: &[T]) -> &T
```

`T: PartialOrd` reads "`T` is a type that implements `PartialOrd`".

## The two things a bound does

| | No bound, `<T>` | A bound, `<T: PartialOrd>` |
|---|---|---|
| The body | cannot use `>` | can use `>` |
| A call | puts in any type | puts in only a type that can be compared |

So where an error appears tells you its cause.

| Where the error is | What it means | Where to fix |
|---|---|---|
| the body of the generic function | the body did something not in the bound | add a bound or change the body |
| the calling line | the type passed does not meet the bound | implement the trait for that type or pass another type |

## Three notations with one meaning

| Notation | When it is used |
|---|---|
| `fn notify(item: &impl Summary)` | to keep it short |
| `fn notify<T: Summary>(item: &T)` | when `T` has to appear in several places |
| `fn notify<T>(item: &T) where T: Summary` | when the bounds are long and the signature is hard to read |

One thing differs. Each `impl Trait` written is **a separate type blank.**

| Signature | The types of `a` and `b` |
|---|---|
| `fn pair(a: &impl Summary, b: &impl Summary)` | may differ |
| `fn pair<T: Summary>(a: &T, b: &T)` | must be the same |

## Several conditions

```rust
fn report<T: Display + PartialOrd>(a: T, b: T)

fn mix<T, U>(a: &T, b: &U) -> String
where
    T: Display + Clone,
    U: Summary,
```

`+` means "both". If the body prints with `{}` and compares with `>`, both traits have to be written.

## Bounds you will see often

| Bound | What the body becomes able to do |
|---|---|
| `PartialEq` | `==`, `!=` |
| `PartialOrd` | `<`, `>`, `<=`, `>=` |
| `Display` | print with `{}`, `to_string()` |
| `Debug` | print with `{:?}` |
| `Clone` | `.clone()` |
| `Copy` | take the value behind a reference as it is |

## `-> impl Trait`

```rust
fn newest() -> impl Summary
```

It means "this returns **some one** type that implements `Summary`, and does not say which".

| Position | Who settles the type |
|---|---|
| `impl Trait` on an argument | the caller. Each call may pass a different type |
| `impl Trait` on the return | the function. One function, one type |

With the value it receives, the caller may use only the methods of that trait. Even when the function really returns a `Post`, `item.text` does not compile. Nor may the two branches of an `if` return different types.

## An `impl` with a condition

| Code | How to read it |
|---|---|
| `impl<T: Display + PartialOrd> Pair<T> { ... }` | only a `Pair<T>` whose `T` meets the condition has these methods |
| `impl<T: Display> ToString for T { ... }` | implements `ToString` for **every** type that implements `Display` |

The second is called a blanket impl. Implementing `Display` brings `to_string()` along because the standard library holds this `impl`.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `T: Summary` | `T` is a type implementing `Summary` |
| `T: Display + PartialOrd` | `T` is a type implementing both traits |
| `&impl Summary` | a reference to some type implementing `Summary` |
| `where T: Summary` | the bound written after the signature. Same meaning |
| `f64::NAN` | the `f64` value for "not a number". It is what `0.0 / 0.0` gives |

## The reviewer's checkpoints

- **Does the bound match what the body uses?** A bound the body does not use only reduces the types that can be passed. The other way round, a `Clone` in the bound means a clone happens somewhere in the body.
- **`PartialOrd` and floats.** `f64` has `NaN`, for which every comparison is false. Code that finds a maximum with `>` gives a different result depending on where the `NaN` sits.
- **Two `impl Trait` arguments.** Check whether the two types may differ or have to be the same.
- **`-> impl Trait`.** It keeps the caller from leaning on the concrete type. With no reason to hide it, writing the type name reads more easily.
- **Blanket impls.** Methods appear on types nobody touched. On meeting an unfamiliar method on `i32` or `String`, look for an `impl<T: ...> Trait for T`.
