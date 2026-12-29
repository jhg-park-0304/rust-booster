## The model in one line

**A macro is not a function that takes a value and returns one, but a `match` that takes code and turns into code. It is expanded while compiling, and only the expanded result is left at run time.**

```rust
macro_rules! point {
    ($x:expr, $y:expr) => { ($x, $y) };      // shape => code to turn into
    ($v:expr) => { ($v, $v) };
}

point!(7)        // the code here becomes (7, 7)
```

## Functions and macros

| | Function | Macro |
|---|---|---|
| What it takes | A value, already computed | A piece of code |
| Number of arguments | Fixed | May differ from arm to arm |
| How often an argument is computed | Once | As often as the body uses it |
| Signature | Types are written | Only the shape is written |
| Where it is defined | Anywhere | **Above** its use |
| Other things it can do | | Take a name, make a `return` or an item, make a trait implementation |

The cost of a macro is paid by the reader. The call alone does not tell what happens. **What a function can do, write as a function.**

A macro is needed when the number of arguments varies (`println!`), when new syntax is needed (`vec![0; 10]`), when a name or the code itself is handled (`stringify!`, the message of `assert!`), or to repeat the same `impl` for several types.

## Reading a pattern

`$name:kind` takes one piece of code.

| Kind | What it takes |
|---|---|
| `expr` | An expression (`1 + 2`, `f(x)`) |
| `ident` | A single name (`width`) |
| `ty` | A type (`Vec<u8>`) |
| `literal` | A literal (`3`, `"a"`) |
| `tt` | One token, or a bracketed group |

For a repetition, a separator and a count follow `$( ... )`. The right side also uses the same variable inside `$( ... )`.

```rust
macro_rules! my_vec {
    ( $( $x:expr ),* $(,)? ) => {{         // zero or more, separated by commas, a last comma allowed
        let mut v = Vec::new();
        $( v.push($x); )*                  // repeated as many times as was taken
        v
    }};
}
```

Why the braces are doubled in `=> {{ ... }}`: the outer pair is macro syntax, and the inner pair makes the expanded result a single block expression.

## Three things to know

**1. Used several times, computed several times.** Pass a function call to `$x + $x` and it is called twice. `let x = $x;` computes it once.

**2. An `expr` travels as one group.** `square!(1 + 2)` is `(1 + 2) * (1 + 2)`. No need to wrap everything in parentheses as in C.

**3. Names of local variables do not mix (hygiene).** The `x` in the macro's body and the caller's `x` are different variables. To use a variable the macro makes outside it, the name has to be passed as an argument.

## Using it elsewhere

From another module of the same crate, write `pub(crate) use my_macro;` below the definition and use it by path. To offer it to other crates, add `#[macro_export]`, and call functions of your own crate through `$crate::` in the body.

## Reading errors

When the shape does not match, an error without a number appears **at the call** (`no rules expected ...`). When the shape fits but the expanded code is wrong, you get an ordinary error (`E0369` and so on) that points into the body of the macro. `this error originates in the macro ...` is added at the end.

To see what a macro expands to, run `cargo install cargo-expand` and then `cargo expand`.

## Reviewer's checkpoints

- Is there a reason a function or a generic does not do?
- Does the same `$x` appear twice or more in the body? What happens when an expression with a side effect is passed?
- Is there a `return` or a `?` inside the macro? It leaves the calling function, and that cannot be seen at the call.
- Does it accept a last comma (`$(,)?`)?
- Is an `unsafe` hidden inside the macro? The caller does not even know they are using `unsafe`.
