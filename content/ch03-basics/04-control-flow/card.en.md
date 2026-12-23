## The one-line model

**A condition must be a `bool`, and `if` and `loop` are expressions that produce a value.**

## `if`

```rust
if count > 0 {
    println!("has items");
}
```

Only a `bool` may stand in the condition. Numbers and strings are not treated as true or false, so `if count { ... }` does not compile. You write the comparison out, as in `count > 0` or `count != 0`.

`if` is an expression, so it can be used as a value.

```rust
let label = if score >= 60 { "pass" } else { "fail" };
```

Used as a value, it follows two rules.

- **Both branches must have the same type**, because `label` can have only one type.
- **There must be an `else`.** An `if` without `else` has no value to give when the condition is false.

## Three loops

```rust
loop {                      // repeats for ever. Leave with break
    if done { break; }
}

while n > 0 {               // while the condition holds
    n -= 1;
}

for x in [10, 20, 30] {     // once per element
    println!("{x}");
}
```

A `loop` can **return a result** by writing a value after `break`.

```rust
let found = loop {
    n += 1;
    if n * n > 50 {
        break n;            // the value of the whole loop is n
    }
};
```

## Ranges

| Code | Values |
|---|---|
| `1..4` | 1, 2, 3. The end is excluded |
| `1..=4` | 1, 2, 3, 4. The end is included |
| `(1..4).rev()` | 3, 2, 1 |

The difference between `..` and `..=` is a single `=`. Most off-by-one bugs come from here.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `if c { a } else { b }` | `a` or `b` depending on the condition. Usable as a value |
| `else if c2 { ... }` | chains another condition |
| `break;` | ends the innermost loop |
| `break value;` | ends a `loop` and returns `value` as the loop's value |
| `continue;` | skips the rest of this iteration |
| `for i in 0..n` | `i` goes from 0 to `n - 1` |
| `!done`, `a && b`, `a \|\| b` | not, and, or |

## Reviewer's checkpoints

- **Is the end of the range right?** `0..n` and `0..=n` differ by one iteration. Used as an index, `0..=len` is a panic.
- **Does `for i in 0..n` use `a[i]`?** Check that `n` came from `a.len()`. If the index is not needed, `for x in a` is safer.
- **Does the condition of a `while` change inside the loop?** If not, it never ends.
- **Does a `loop` have a `break` that can be reached?**
- **Do the two branches of an `if` used as a value really mean the same kind of thing?** The compiler checks that the types match; it does not check the meaning.
