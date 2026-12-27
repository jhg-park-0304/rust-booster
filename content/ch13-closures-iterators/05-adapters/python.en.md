Python has both lazy and eager forms. Rust's adapters match the lazy ones.

| Python | When it runs | Rust |
|---|---|---|
| `[f(x) for x in v]` | right on that line | `v.iter().map(f).collect::<Vec<_>>()` |
| `(f(x) for x in v)`, `map(f, v)` | when someone pulls | `v.iter().map(f)` |
| `filter(p, v)`, `(x for x in v if p(x))` | when someone pulls | `v.iter().filter(p)` |
| `list(it)` | pulls everything on that line | `it.collect::<Vec<_>>()` |
| `sum(it)` | pulls everything on that line | `it.sum()` |

The list comprehension, the form Python developers use most, is **eager.** Read Rust's `v.iter().map(f)` with that habit and you will think "`f` runs here". Rust has no syntax matching a list comprehension. `map(...)` with `.collect()` on the end plays that part.

**Items flowing one at a time is the same too.** Wrap `filter(p, map(f, v))` in `list` and it runs in the order `f(1)`, `p(...)`, `f(2)`, `p(...)`.

Three things differ.

**An unused lazy value.** In Python, writing only `map(save, items)` and dropping the result saves nothing and gives no warning. Rust warns with `unused Map that must be used`.

**What the closure in `filter` receives.** In Python's `lambda x: x > 1`, `x` is the item itself. Rust's `filter` hands over a reference to the item, so sometimes a layer has to come off, as in `|x| *x > 1`.

**The type of the result.** `list(it)`, `set(it)` and `dict(it)` choose the destination by function name. Rust has one method, `collect`, and the destination is chosen by type. `let s: HashSet<i32> = it.collect();`
