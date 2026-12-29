Python has no split between refutable and irrefutable. Every unpacking and every "there will be a value" is checked while the program runs. Rust works out "this can fail to match" from the type, and does not compile code that leaves that case unwritten.

| Goal | Python | Rust |
|---|---|---|
| Take from a dict and use at once | `count = d.get("cake")`. A missing key lets `None` flow on | `let Some(count) = d.get("cake");` is `E0005` |
| Go back when it is missing | `if count is None: return` | `let Some(count) = d.get("cake") else { return; };` |
| Loop over a list with `None` in it | `for x in items:`. `TypeError` on the line that uses it | `for Some(x) in items` is `E0005` |
| Unpacking a fixed length | `a, b = xs`. `ValueError` on another length | fine for an array. `E0005` for a slice |

**A `None` blows up where it is used, not where it was fetched.**

```python
count = stock.get("cake")     # None
...
print(count + 1)
# TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'
```

Any amount of code can sit between the line where `get` returned `None` and the line that raises. In Rust `get` returns an `Option<&i32>`, and the very line that tries to take it apart with `Some(count)` asks "and for a `None`?". You have to write the answer before you can go on to the next line.

**`let ... else` stands where a Python guard clause stands.**

```python
def run(line):
    words = line.split()
    if not words:
        print("(empty line)")
        return
    command, *args = words
```

```rust
let Some(command) = words.next() else {
    println!("(empty line)");
    return;
};
```

In Python "check" and "take" are separate, so taking without checking is fine as far as the syntax goes. In Rust's `let ... else` the pattern that takes is the check, and it does not compile unless the `else` leaves (`E0308`).

**What a Python developer should watch for.**

- Meeting an `E0005` and, out of Python habit, deciding "the value will be there anyway" and adding `.unwrap()` puts you where Python is: a panic when it is missing. rustc's help suggests `let ... else`.
- Python's `match` passes by quietly when no `case` matches. Rust's `match` has to handle every case, which is why its last arm is so often an irrefutable pattern (`_` or a name).
- In Rust the answer to "can this pattern fail?" is in the type. `Option`, `Result`, an enum with several variants, a slice, and integer and string literals are on the side that can fail.
