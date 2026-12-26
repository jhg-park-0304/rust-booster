The same function in Python is one line. The difference is what the returned value holds on to.

```python
def search(query: str, contents: str) -> list[str]:
    return [line for line in contents.splitlines() if query in line]
```

| The job | Python | Rust |
|---|---|---|
| Splitting into lines | `contents.splitlines()`, which makes **a new string** per line | `contents.lines()`, which gives `&str`s pointing into `contents` |
| Containment | `query in line` | `line.contains(query)` |
| The result | `list[str]`, each line an object of its own | `Vec<&'a str>`, references borrowed from `contents` |
| `contents` while the result is in use | may be gone | **has to stay alive** |
| Tests | `pytest`, in a separate `test_*.py` | `cargo test`, in `#[cfg(test)] mod tests` in the same file |

**What the signature tells you.** Python's `-> list[str]` does not say how the result relates to `contents`. It does not need to, because `splitlines` makes copies. Rust's `search` does not copy. In exchange, the fact "the result borrows from `contents`" has to be written into the signature as `'a`. Reading that one mark tells you, without looking at the body, that `query` may be thrown away after the call and `contents` may not.

**Red, green, refactor.** The order of TDD is the same in any language. Rust adds one more stage, which is compiling. Under pytest, a test that calls a function that does not exist yet still runs and fails with `NameError`. In Rust it is a compile error, and **none** of the tests run. That is why the Book first makes a function that returns `unimplemented!()` or an empty `vec![]`, so that the code compiles, and then watches the test fail.
