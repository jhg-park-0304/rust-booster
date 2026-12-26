Python has no such thing as "what a test cannot see". In Rust, the place of the test decides it.

| | Python (pytest) | Rust |
|---|---|---|
| Where tests live | usually `tests/test_*.py`, in files apart from the code | unit tests in the **same file** as the code, integration tests in `tests/` |
| Private items | `_helper` is only a convention. A test can do `from pricing import _helper` | a compile error (E0603) from `tests/`. Only unit tests can call them |
| Is test code shipped? | depends on how the package is built | `#[cfg(test)]` and `tests/` are not part of `cargo build` |
| Shared helpers | `tests/conftest.py`, which pytest reads on its own | `tests/common/mod.rs`, with `mod common;` in each file that uses it |
| Logic in the executable | everything can be imported except what is under `if __name__ == "__main__":` | items of `src/main.rs` cannot be `use`d from `tests/` |
| After a failure | runs to the end by default. `-x` stops at the first failure | stops at the failing target by default. `--no-fail-fast` runs to the end |

What feels strangest coming from Python is writing unit tests in the same file as the code. The reason is visibility. Only a `mod tests` in the same file can see private functions. In Python `_helper` can be imported from anywhere, so keeping the tests apart loses nothing.

In the other direction, Rust's `tests/` gives a guarantee Python does not have. That a test there compiles means it used the public API only. In Python a test can lean on `_helper` and nothing stops it before it runs.

The default in the last row is the opposite. Used to pytest, it is easy to read failure output from `cargo test` as "this is all that failed". Failure output from `cargo test` means "this is how far it ran".
