## One-line model

**A guard is an `if` asked once more after the pattern has matched, and `@` gives a name to a value the pattern tests.**

```rust
match reading {
    Some(n) if n == limit => ...,      // this arm only when the pattern matches and the condition is true
    Some(n @ 1..=9) => ...,            // tests for 1..=9 and uses that value as n
    Some(n) => ...,
    None => ...,
}
```

## Guards: conditions a pattern cannot write

A pattern looks only at the **shape** of a value and at **constants**. A condition that compares with another variable or needs a calculation goes in a guard.

```rust
Some(n) if n == limit => ...        // compares with an outer variable. Some(limit) would make a new variable
Some(n) if n % 2 == 0 => ...        // a calculation
Cart { coupon: Some(off), total, .. } if off <= total => ...   // compares two bound values
```

When the guard is false, that arm is **as if it were not there**, and matching goes on from the next arm. The `match` as a whole does not fail.

## Three things to know about guards

**1. The guard is outside the `|`.** A guard applies to the whole arm.

```rust
4 | 5 | 6 if y => ...       // (4 | 5 | 6) if y.  Not only the 6
```

**2. An arm with a guard is not counted in the exhaustiveness check.** rustc does not evaluate the guard's expression. Arms that cover everything to a human eye still give `E0004`.

```rust
match n {
    n if n < 0 => "negative",
    n if n == 0 => "zero",
    n if n > 0 => "positive",       // error[E0004]: `i32::MIN..=i32::MAX` not covered
}
```

```text
= note: match arms with guards don't count towards exhaustivity
```

Take the guard off the last arm, or move the conditions into patterns (`..0`, `0`, `1..`). A condition that can be written as a pattern is better written as one: rustc then finds gaps and fully shadowed arms.

**3. A bound value cannot be moved inside a guard.** A guard only reads.

```text
error[E0507]: cannot move out of `text` in pattern guard
```

## `@`: test and name at once

Test with a range or a literal and the value has no name; write a name and there is no test. `@` joins the two.

| Written | Tests | Name usable in the arm |
|---|---|---|
| `id: 3..=7` | yes | none |
| `id` | no | `id` |
| `id: n @ 3..=7` | yes | `n` |

The order is `name @ pattern`. `@` binds tighter than `|`, so taking several values under one name needs parentheses.

```rust
code @ (301 | 302 | 307) => ...     // fine
code @ 301 | 302 | 307 => ...       // (code @ 301) | 302 | 307.  error[E0408]: variable `code` is not bound in all patterns
```

Patterns joined by `|` must **all bind the same names**.

`@` can also go on a whole value. Then the whole and a part **cannot both be moved**.

```rust
failed @ Job { retries: 3.., .. } => archive(failed),   // only tests. Fine
failed @ Job { name, retries: 3.. } => ...               // moves name as well. error[E0382]
```

## Slice patterns (beyond the Book)

Chapter 19 of the Book does not have them, but this is where `@` and `..` meet most often.

```rust
match words.as_slice() {
    [] => ...,                      // empty
    ["add", item] => ...,           // exactly two, the first being "add"
    ["add", items @ ..] => ...,     // starts with "add". The rest is items (a slice)
    [first, .., last] => ...,       // two or more
    [first, rest @ ..] => ...,      // one or more
}
```

`..` covers zero elements too. `["add", items @ ..]` matches `["add"]`, and `items` is then an empty slice. This replaces code that checks a length and then indexes (`if words.len() == 2 { words[1] }`). The length check and the taking-out are in one pattern, so they cannot disagree.

## Reviewer checkpoints

- Is there a `match` that ends in arms with guards only? To compile it must have a `_` somewhere. Check what actually reaches that `_`.
- Can the guard's condition be written as a pattern (`n if n >= 1 && n <= 9` is `1..=9`)? Moved into the pattern, it gets the gap check.
- The order of the arms. A false guard falls to the arms below, and when an upper arm is true, a "better" arm below is never looked at.
- Are the parentheses missing from a `name @ a | b`?
- In `whole @ Struct { field, .. }`, does the field really have to be taken out? Often a test is all that is needed.
