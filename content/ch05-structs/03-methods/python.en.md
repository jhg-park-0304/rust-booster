Python also writes `self` out as the first parameter of a method. It looks the same, but Python's `self` comes in only one kind: **a reference that can always be changed**.

```python
class Ticket:
    def __init__(self, code):
        self.code = code

    def redeem(self):
        return self.code

ticket = Ticket("A-17")
print(ticket.redeem())
print(ticket.redeem())      # the second call works too. Preventing it takes a flag checked at run time
```

Written in Rust as `fn redeem(self)`, the second call is a compile error.

| | Python | Rust |
|---|---|---|
| Does a method change the object? | read the body to find out | `&self` cannot. `&mut self` can |
| A method callable only once | a flag and a run-time check | taking `self` makes the compiler prevent it |
| How an instance is built | one `__init__`, called as `Ticket(...)` | a plain function, `Ticket::new(...)`. There can be several, with different names |
| A function called without an instance | `@staticmethod`, `@classmethod`. Also callable through an instance | an associated function. Called only as `Type::f()` |
| Attributes not in the definition | a method can create one at any time with `self.x = ...` | only the fields in the struct definition |

Reading a Python class means searching each body for what the method changes on `self`. In Rust half of that answer is in the signature. Skip the `&self` methods and read only the `&mut self` and `self` ones, and you have seen every method that can change the value.

Python's `__init__` fills in attributes one by one **after** the object exists. So a partly filled object exists for a moment, and a forgotten attribute shows up later as an `AttributeError`. Rust's `new` returns a value with every field filled at once by `Self { ... }`, so there is no half-built instance.
