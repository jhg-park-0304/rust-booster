## One-line model

**Inside a pattern a literal or a constant compares a value, and a lowercase name does not compare. It accepts anything and binds it to a new variable.**

```rust
match used {
    0 => ...,              // is it equal to 0
    FREE_LIMIT => ...,     // is it equal to the value of const FREE_LIMIT
    limit => ...,          // no comparison. Takes every remaining value and binds it to limit
}
```

## How a pattern matches a value

| Pattern | What it does |
|---|---|
| `3`, `'a'`, `"add"`, `true` | is it that value |
| `FREE_LIMIT` (a `const`), `Direction::Left` (a variant) | is it that constant, that variant |
| `n`, `limit` (a variable name) | always matches. Binds the value to a new variable |
| `1 \| 2 \| 3` | is it one of these |
| `1..=5`, `'a'..='z'` | is it in the range. Both ends are included |
| `1..5` | is it in the range. The end, `5`, is left out |
| `101..`, `..=0` | a range open on one side |

## A name is not a comparison

```rust
let limit = 10;
match reading {
    Some(limit) => println!("{limit}"),    // a new limit, unrelated to the outer one
    _ => ...,
}
```

`Some(limit)` is not "is it `Some(10)`" but "if it is a `Some`, call what is inside `limit`". The new name is visible only inside that arm and shadows the outer `limit`. When the `match` ends, the outer `limit` is as it was.

There are two ways to compare with the value of a variable.

- Make it a `const`. A constant with an uppercase name is compared by value in a pattern.
- Use a match guard: `Some(n) if n == limit` (the last lesson of this chapter).

Writing an enum variant without `Direction::` is the same kind of mistake. `Left =>` becomes a new variable called `Left` that takes every value. rustc stops this with `E0170`.

## Order and overlap

A `match` runs only the first arm that matches, from the top. With a wide pattern above, a narrow pattern below never runs.

```rust
'a' | 'e' | 'i' | 'o' | 'u' => "vowel",     // the narrow one first
'a'..='z' => "consonant",                    // the remaining lowercase letters
```

When a lower arm can **never** run, rustc warns (`unreachable_patterns`). When it is only partly covered, there is no warning.

## The ends of a range

| Written | 5 goes to | Warning |
|---|---|---|
| `0..=5` then `6..=10` | the first arm | none |
| `0..=5` then `5..=10` | the first arm | `overlapping_range_endpoints` |
| `0..5` then `6..=10` | neither | `non_contiguous_range_endpoints` |
| `0..5` then `5..=10` | the second arm | none |

- A range works only on numbers and `char`. On strings it is `E0029`.
- A range whose start is greater than its end is `E0030`.
- A `match` on an integer has to handle **every** value of the type. Stopping at `0..=100` on a `u8` gives an `E0004` that says `101_u8..=u8::MAX` is missing.

## `_` and an open range

```rust
80..=100 => "full",
_ => "invalid",          // a gap above also ends up here

80..=100 => "full",
101.. => "invalid",      // a gap above is E0004
```

Both compile and today they do the same thing. The difference appears when a range above is edited wrongly. The `_` quietly takes a value that fell into the gap, and `101..` leaves the gap as a compile error.

## Reviewer checkpoints

- **Is a lowercase name in an arm standing where a value was meant to be compared?** Be suspicious when a variable of the same name exists outside.
- **Does the range end in `..` or `..=`?** Try the boundary values (500, 501, 5000) one at a time.
- **Is a wide arm above a narrow one?** Covering only part of it gives no warning.
- **Does an integer `match` end in `_`?** With every range written out, the compiler finds the gaps for you.
