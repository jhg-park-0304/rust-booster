In Python, making a cycle is usually not a problem, because on top of reference counting a separate **gc that finds and cleans up cycles** runs. Rust has no such gc.

| | Python (CPython) | Rust |
|---|---|---|
| Cleaned up when the count reaches 0 | yes | yes (`Rc`) |
| Objects tied in a cycle | the gc finds and cleans them up later | **never cleaned up** |
| Weak reference | `weakref.ref(obj)` | `Rc::downgrade(&rc)` |
| Getting the value from one | `w()` gives the object or `None` | `w.upgrade()` gives `Some(rc)` or `None` |
| Leaving out the `None` check | an `AttributeError` at run time | does not compile |

**Python clears cycles away.**

```python
import gc

class Link:
    def __init__(self, name):
        self.name = name
        self.other = None

    def __del__(self):
        print("del", self.name)

p = Link("p")
q = Link("q")
p.other = q
q.other = p
del p, q
print("after del")    # nothing has been cleaned up yet
gc.collect()          # del p and del q are printed
```

After `del p, q` the two objects point at each other, so the count does not reach 0. Up to here it is the same as an `Rc` cycle in Rust. The difference is what comes next. Python's gc finds "cycles that cannot be reached from outside" and cleans them up. Rust has no such step, so the same structure stays until the program ends.

So if you have been writing trees in Python where parent and child point at each other without a second thought, in Rust the same structure has to be carried over **with a decision about which side owns.**

**`weakref` is `Weak`.**

```python
import weakref

class Owner:
    pass

o = Owner()
w = weakref.ref(o)
print(w() is o)    # True
del o
print(w())         # None
```

`w()` is Rust's `w.upgrade()`. It returns the object if it is alive, and `None` if it is gone. In Python it can be used without a check, as in `w().name`, and once the object is gone that is an `AttributeError` at run time. In Rust `upgrade()` returns an `Option`, so code that does not handle `None` does not compile.

In Python `weakref` is a tool used now and then, in places such as a cache or a list of observers where "the object should not be kept alive". In Rust it is needed in every data structure with a two-way relation. What the gc was doing for you is written down directly in the types.
