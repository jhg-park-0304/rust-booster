In Python **every variable may be `None`.** There is the type hint `Optional[int]`, but it has no effect on execution.

```python
def find_age(users, name):
    for user, age in users:
        if user == name:
            return age
    # returns None when not found

age = find_age([("ferris", 3)], "crab")
print(age + 1)      # TypeError at run time
```

In Rust the return type of this function is `Option<u32>`, and `age + 1` does not compile.

| | Python | Rust |
|---|---|---|
| A value that may be absent | any value may be `None` | only an `Option<T>` may be `None`. A `T` never is |
| Using an absent value as it is | `TypeError` or `AttributeError` at run time | compile error |
| Checking for presence | `if x:` treats `0`, `""` and `[]` as false too. The exact check is `if x is not None:` | `x.is_some()`, `match`. `Some(0)` is a present value |
| Default value | `x or 10` turns `0` into 10 as well | `x.unwrap_or(10)`. `Some(0)` gives 0 |
| Not found | `str.find` gives `-1`, `dict.get` gives `None`, `list.index` raises | all of them an `Option` |

How Python says "not found" differs from function to function. `"nobody".find("@")` returns `-1`, a value that can be used as an index as it stands, so a wrong result comes out silently. Rust made all of these an `Option`, and an `Option<usize>` cannot be used as an index.

Rust's `unwrap()` is the same as Python's everyday behaviour: assume the value is there, and die on the spot when it is not. The difference is that in Rust the assumption **stays in the code as the text `unwrap()`**. A reviewer can search for that text.
