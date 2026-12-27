If you know Python's docstrings and `doctest`, you know half of this. The other half is where the mistakes come from.

| | Python | Rust |
|---|---|---|
| Where documentation goes | the **first statement** of the function body. `"""..."""` | **above** the function. `///` |
| Documentation for a whole module or crate | `"""..."""` at the top of the file | `//!` at the top of the file |
| Format | none fixed. reST, Google style, NumPy style | Markdown |
| Building the docs | a separate tool such as Sphinx | `cargo doc`. It is built in |
| Reading it at run time | `help(f)`, `f.__doc__` | not possible. Documentation is used only at compile time |
| Examples as tests | `doctest`. You have to turn it on | `cargo test` runs them **always** |

**The position differs.** A Python docstring goes under the `def` line, inside the body. Write `///` in the same place in Rust and it does not compile: `///` is an attribute that attaches to what follows, and an attribute cannot be put on the first expression of a body. It is the first mistake people coming from Python make.

```python
def with_tax(price, percent):
    """Adds percent percent tax to price."""
    return price + price * percent // 100
```

```rust
/// Adds `percent` percent tax to `price`.
fn with_tax(price: u32, percent: u32) -> u32 {
    price + price * percent / 100
}
```

**Python's doctest compares output, and Rust's doc test runs a program.**

```python
def with_tax(price, percent):
    """
    >>> with_tax(1000, 10)
    1100
    """
```

Python's doctest runs the expression after `>>>` and checks that **the printed characters** equal the next line. A Rust example is ordinary Rust code, and it passes if it runs to the end without `assert_eq!` panicking. That makes a Rust example code a user can copy and use as it is.

**The default differs.** In Python, the examples in docstrings run only if you run `python -m doctest` or give pytest `--doctest-modules`. In a project that has not turned it on, a wrong example goes unnoticed. In Rust `cargo test` runs them by default, so to switch an example off you have to **write** `ignore` or `no_run` **on purpose.** That is why those words stand out in review.

**Looking from outside is different too.** Python's doctest runs inside the module, so it can call a `_private` function as well. Rust's doc test is compiled outside the crate, so it can call only what is `pub`, through a path that starts with the crate's name.
