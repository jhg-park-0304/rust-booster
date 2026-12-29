## One-line model

**There are two kinds of pattern: an irrefutable pattern matches whatever value arrives, and a refutable pattern can fail to match. Each place accepts a fixed kind.**

```rust
let x = 5;                          // x: anything matches. irrefutable
let (a, b) = pair;                  // a tuple is always a tuple. irrefutable
if let Some(n) = maybe { ... }      // does not match a None. refutable
```

## The type decides the kind

The test is not what the pattern looks like but **whether the type has values of another shape**.

| Pattern | Type of the value | Kind |
|---|---|---|
| `x`, `_` | anything | irrefutable |
| `(a, b)`, `Point { x, y }`, `Celsius(d)` | tuple, struct | irrefutable |
| `Some(n)`, `Ok(n)` | `Option`, `Result` | refutable. There is `None`, `Err` |
| `0`, `1..=5`, `"add"` | integer, string | refutable. There are other values |
| `Source::Sensor(r)` | an enum with one variant | irrefutable |
| `Source::Sensor(r)` | an enum with two or more variants | refutable |
| `[a, b]` | an array `[i32; 2]` | irrefutable. The length is in the type |
| `[a, b]` | a slice `&[i32]` | refutable. The length is decided at run time |

## Places and kinds

| Place | Irrefutable | Refutable |
|---|---|---|
| `let`, `for`, parameters of functions and closures | the only kind allowed | `E0005` |
| `if let`, `while let`, `let ... else` | allowed, with a warning (`irrefutable_let_patterns`) | what they are for |
| Arms of a `match` | goes in the last arm | the arms before it |

Why `let Some(x) = value;` is refused is simple. For a `None` there is no value to put in `x`, and a `let` has nowhere to write "then do this".

```text
error[E0005]: refutable pattern in local binding
  |
8 |     let Some(count) = stock.get("cake");
  |         ^^^^^^^^^^^ pattern `None` not covered
```

The other way round, `if let x = 5` compiles with a warning, because a condition that always holds is not a condition.

## let ... else

This syntax attaches to a `let` what to do when it does not match.

```rust
let Some(command) = words.next() else {
    println!("(empty line)");
    return;
};
println!("{command}");          // command stays visible from here on
```

- **The `else` block has to leave.** It ends in one of `return`, `break`, `continue` or `panic!`. Producing a value is `E0308`. When the pattern did not match there is no value for the name, so execution must not continue below.
- **The bound names stay in the scope the `let` is in.** With `if let` the names are shut inside the braces. This is the biggest difference between the two.

| | Where the names are visible | When it does not match |
|---|---|---|
| `if let P = v { A }` | inside `A` | skips it |
| `if let P = v { A } else { B }` | inside `A` | runs `B` and goes on |
| `let P = v else { B };` | everything below | runs `B` and **leaves** |

When several things have to be checked, nesting `if let` makes the indentation grow, while `let ... else` written one after another gathers the "cannot go on" cases at the top and lets the main work continue unindented.

## Reviewer checkpoints

- **Was an `E0005` fixed with `.unwrap()`?** It compiles, but the case that does not match has only been turned into a panic. Write that case down with `let ... else` or `match`.
- **What does the `else` of a `let ... else` do before it leaves?** Check whether a silent `return` is right, or whether a log line or an error should be left behind.
- **Did an `if let` get a warning?** `irrefutable_let_patterns` is a sign that the author wrongly believes the type has another case.
- **Is an enum with a single variant taken apart with `let`?** Today that is fine. When a variant is added that `let` stops with `E0005`, and that is a good error: it points at what to fix.
