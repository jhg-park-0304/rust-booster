Python's `match` has guards too (`case ... if ...`) and naming (`as`), and its list patterns look almost the same as Rust's slice patterns. Two things differ. The precedence of `as` and `@` is opposite, and Python **does not tell you about a missing case.**

| | Python | Rust |
|---|---|---|
| Guard | `case n if n < 0:` | `n if n < 0 =>` |
| Guard and `\|` | `case 1 \| 2 \| 3 if express:`. Applies to all three | `1 \| 2 \| 3 if express =>`. Applies to all three |
| A `match` that ends in guards only | passes silently when no case matches | `E0004`. Does not compile |
| Test and name | `case (301 \| 302 \| 307) as code:` name last | `code @ (301 \| 302 \| 307)` name first |
| Without parentheses | `case 301 \| 302 \| 307 as code:` takes all three as `code` | `code @ 301 \| 302 \| 307` is `E0408` |
| Taking the rest | `case [first, *rest]:` `rest` is a new list | `[first, rest @ ..]` `rest` is a borrowed slice |
| Skipping the rest | `case ["move", src, *_, dst]:` | `["move", from, .., to]` |

**When every guard is false, Python says nothing.**

```python
def sign(n):
    match n:
        case n if n < 0:
            return "negative"
        case n if n > 0:
            return "positive"

print(sign(0))      # None
```

Zero was left out, there is no error, and the function returns `None`. The trouble shows somewhere far away, where the `None` gets used. Rust does not count an arm with a guard towards exhaustiveness, so the same code fails to compile and demands one arm without a guard. Writing that last arm is the moment of deciding "what arrives here".

**`as` is looser than `|`, and `@` is tighter than `|`.**

```python
case 301 | 302 | 307 as code:      # (301 | 302 | 307) as code
```

```rust
code @ 301 | 302 | 307             // (code @ 301) | 302 | 307  ->  E0408
code @ (301 | 302 | 307)           // write it like this
```

What works without parentheses in Python needs them in Rust. Binding a name in only one alternative is refused by both languages. Python's message is `SyntaxError: alternative patterns bind different names`.

**What a Python developer should watch for.**

- Python has no range patterns, so ranges are written as guards: `case n if 400 <= n <= 599:`. Carry that habit into Rust as `n if n >= 400 && n <= 599` and it works, and throws away rustc's gap check. In Rust it is `n @ 400..=599`.
- The `rest` of `case [first, *rest]` is a new, copied list. Rust's `rest @ ..` borrows a part of the original slice: nothing is copied, and it can be used only while the original value is alive.
- A name received with Python's `as` and the original object just refer to the same object, so there is no "taking both the whole and a part" problem. In Rust, `whole @ Job { name, .. }` tries to give one `String` to two owners, which is `E0382`.
