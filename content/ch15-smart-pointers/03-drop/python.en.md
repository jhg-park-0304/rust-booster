Two things in Python do the job of `Drop`. The one that resembles it is not `__del__` but **`with`.**

| | Python | Rust |
|---|---|---|
| Where cleanup code goes | `__exit__` (a context manager), `__del__` | `Drop::drop` |
| Cleanup at the end of a range | you have to write a `with` block | automatic for every variable |
| When cleanup happens | `with`: at the end of the block. `__del__`: the language makes no promise | at the very place the owner goes away |
| Cleaning up early | end the `with` block early, or call `close()` | `drop(x)` |
| Using it after cleanup | allowed. Using a closed file is an error at run time | `E0382`. It does not compile |

**What `with` does is the default in Rust.**

```python
with Lock("w"):          # a class whose __enter__ and __exit__ print its name
    print("inside")
print("after with")
# enter w
# inside
# exit w
# after with
```

Rust has no need for `with`. Writing `let guard = Guard::new();` is enough for the cleanup to happen at the end of the scope. In Python, leaving `with` out and writing only `f = open(...)` makes it unclear when the file is closed. Rust has no way to leave it out like that.

**`del` is not `drop`.**

```python
g = Guard("g")           # a class whose __del__ prints "del" and its name
h = g
del g
print("after del g")     # __del__ has not been called yet
del h                    # "del g" is printed here
```

`del g` **only removes one name.** `h` still points at the same object, so the object is alive. Rust's `drop(g)` cleans up the value itself, and if `g` were borrowed somewhere else it would not compile.

**Why not to lean on `__del__`.** CPython calls `__del__` as soon as the last name goes away, but that is how CPython is built, not a promise of the language. An object caught in a reference cycle stays until the gc runs. This is why Python recommends `with` for releasing resources. Rust's `Drop` has a fixed moment, so the cleanup of resources such as locks and files can be left to it.

**Order.** Rust fixes that variables are cleaned up in the reverse of the order they were made. In Python the same rule is `with a, b:` calling `__exit__` for `b`, then `a`. Something acquired later may be relying on something acquired earlier.
