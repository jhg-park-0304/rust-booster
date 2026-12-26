`#[should_panic]` sits where `pytest.raises` does, but it is far less precise.

```python
def test_rejects_150():
    with pytest.raises(ValueError, match="at most 100"):
        percent(150)
```

```rust
#[test]
#[should_panic(expected = "at most 100")]
fn rejects_150() {
    percent(150);
}
```

| | Python (pytest) | Rust |
|---|---|---|
| What it covers | only the lines inside the `with` block | the **whole** test function |
| What tells failures apart | the **type** of the exception, and the message if you ask | there is no type. Only the message |
| When another kind of failure happens | expecting `ValueError` and getting `IndexError` fails | without `expected`, any panic passes |
| Comparing the message | `match=` is a regular-expression search | `expected =` only asks whether the text is contained |
| When nothing is raised | fails (`DID NOT RAISE`) | fails (`test did not panic as expected`) |

In Python, `pytest.raises(ValueError)` alone filters out the wrong failure, because exceptions have types. A Rust panic has no type, so a bare `#[should_panic]` counts a division by zero or an index error as "the expected panic". `expected` stands in for what the exception type did in Python.

The missing `with` block is a difference too. `pytest.raises` lets the setup stay outside the block, while `#[should_panic]` covers the whole function. A panic in the setup passes as well.

What comes closer to a Python exception is the `Result` of chapter 9. The error has a type, and which error it is can be compared as a value.

```rust
assert_eq!(parse_port("0"), Err(String::from("port 0 is reserved")));
```

So in Rust a failure that can be recovered from is returned as a `Result`, and the test compares that value. `#[should_panic]` is for the cases decided to be "this input is a bug in the program".

A test that returns a `Result` is a shape Python does not have. A Python test fails by simply letting the exception out. In Rust `?` plays that part, and using `?` requires the function to return a `Result`.
