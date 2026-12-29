Python has no macros. The things that do similar work all happen **while running**. A Rust macro is expanded at compile time, and that is the end of it.

| What you want | Python | Rust |
|---|---|---|
| Calls with varying numbers of arguments | `*args`, `**kwargs`, defaults | Arms and repetition of a macro |
| A dict literal | There is syntax, `{"http": 80}` | `HashMap::from([...])`, or a macro |
| The text of an expression | `f"{width=}"` in an f-string | `stringify!`, `dbg!` |
| An assert that shows the failed expression | pytest rewrites `assert` | `assert!` is a macro |
| Adding methods to a class | Decorators, metaclasses | A derive macro (next lesson) |

**Why `println!` is not a function.** A Rust function has a fixed number of arguments and fixed types. To take any number, as `print(a, b, c)` does, it has to be a macro. Something is gained in exchange. Get the number wrong, as in `println!("{} {}", a)`, and **it does not compile**. Python's `"{} {}".format(a)` gives an `IndexError` only when run.

**When arguments are computed.** A Python function always computes its arguments first.

```python
log.debug(expensive())      # expensive() runs even when debug is off
```

A macro takes code, so it can put off the computation or skip it. `debug_assert!(expensive())` does not call `expensive()` in a release build. The same property is behind the bug of computing something twice.

**The closest comparison is pytest.** When pytest reads a test file, it turns `assert a == b` into different code, so that a failure shows both values. In taking code and giving back code, it is a macro. Python needs special machinery for that; in Rust it is a feature of the language.

**What a Python developer should watch for.**

- Something with a `!` is not a function. Do not assume that its arguments are computed first; look at the documentation.
- It is not like building code from strings or using `exec`. The result of a macro is type checked exactly like ordinary code.
- Before "similar code appears three times, let us make a macro", think of generic functions and traits. Most of what you would put in a function in Python can be a function in Rust too.
