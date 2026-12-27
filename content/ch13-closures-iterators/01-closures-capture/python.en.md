Python has closures too. Both `lambda` and a `def` inside a function use the variables around them. Three things differ.

| | Python | Rust |
|---|---|---|
| A function with no name | `lambda x: x + 1`. One expression only | `\|x\| x + 1`. Several statements fit inside `{ ... }` |
| A function inside a function | an inner `def` uses outer variables | an inner `fn` cannot use outer local variables. Only a closure can |
| Argument types | may differ from call to call | fixed to one type at the first use |
| A default computed only when needed | `d.get(key, load())` always runs `load()` | `unwrap_or(load())` always runs it too. `unwrap_or_else(\|\| load())` runs it only when needed |

**When the name is looked up.** A Python closure remembers the **name** of a variable, and looks up that name's current value when it is called.

```python
base = 10
add_base = lambda x: x + base
base = 100
add_base(1)   # 101
```

A Rust closure is tied to **the variable itself** when it is defined. Below, `let base = 100;` is shadowing, which makes a new variable with the same name, and the closure keeps looking at the original one.

```rust
let base = 10;
let add_base = |x| x + base;
let base = 100;
add_base(1)   // 11
```

Without shadowing, with `let mut base` and an attempt to change it through `base = 100;`, the code does not compile, because the closure is borrowing `base`. That is the next lesson. Either way, a closure's result does not change behind your back the way it can in Python.

**Arguments are evaluated first.** `value or load()` and `value if value is not None else load()` call `load()` only when needed in Python. That property is lost the moment the expression becomes a function argument, in both languages. In Rust the idiom is to put `||` in front and make it a closure.
