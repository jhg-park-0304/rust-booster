The `match` of Python 3.10 starts from the same rule: a bare name after `case` is not a comparison but a capture. From there on the two differ.

| | Python `match` | Rust `match` |
|---|---|---|
| `case 3:` / `3 =>` | compares the value | compares the value |
| A bare name, `case limit:` / `limit =>` | takes anything and binds it | takes anything and binds it |
| Where the bound name lives | the whole function. It **overwrites** an outer name | inside that arm. The outer name is untouched |
| Comparing with a constant | dotted names only (`Limit.FREE`) | a `const`, an enum variant |
| More `case`s after a bare name | `SyntaxError` | a warning (`unreachable_patterns`) |
| One of several | `case 1 \| 2:` | `1 \| 2 =>` |
| Ranges | no syntax. `case n if 1 <= n <= 5:` | `1..=5 =>` |
| A value nobody handles | passes by silently | `E0004` |

**A captured name overwrites the outer variable.**

```python
reading = 5
limit = 10
match reading:
    case 50:
        print("exactly 50")
    case limit:
        print("matched, limit =", limit)     # matched, limit = 5
print("at the end: limit =", limit)          # at the end: limit = 5
```

Python's `case limit:` is the assignment `limit = reading`. After the `match`, `limit` is still 5. Rust code of the same shape has 5 only inside the arm and is back to 10 afterwards, because an arm is a new scope. Both languages allow the same mistake, "what was meant as a comparison became a capture", and in Python it does more damage.

**Comparing with a constant.**

```python
case FREE_LIMIT:     # a capture. With a case after it, SyntaxError:
                     # name capture 'FREE_LIMIT' makes remaining patterns unreachable
case Limit.FREE:     # a dot makes it a value comparison
```

Python tells capture from comparison by whether the name has a dot. Rust tells them apart by what the name is defined as. A name defined as a `const` or an enum variant is a comparison, and anything else is a new variable. So in Rust, deleting the `const`, or leaving the `Direction::` off a variant, changes the meaning of the same line. For the variant, rustc stops it with `E0170`.

**Ranges.**

Python patterns have no ranges, so a guard is used. A guard is an arbitrary condition, so no tool can find the gaps and overlaps for you. Rust's range pattern is a shape the compiler understands: an overlapping endpoint and a gap of one get warnings, and a missing value is `E0004`.

**What a Python developer should watch for.**

- Python's `range(1, 5)` and slices leave out the end, while `1..=5`, the common form in Rust patterns, includes it. Writing `1..5` leaves the end out as Python does. When both forms are mixed in one `match`, work through the boundary values by hand.
- A character test is written `'a'..='z'`, but that is the 26 lowercase ASCII letters. Uppercase letters and letters like `é` are not in it. It is the same range as Python's `"a" <= c <= "z"`.
- A Python `match` that matches no `case` makes a function that returns `None`. Rust stops compiling at that spot.
