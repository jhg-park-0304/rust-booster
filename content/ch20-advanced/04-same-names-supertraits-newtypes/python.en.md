In Python, when a class inherits from several and names clash, **an order (the MRO)** settles it. Rust has no such order, and when it is ambiguous it asks.

```python
class Pilot:
    def fly(self): print("captain speaking")

class Wizard:
    def fly(self): print("up!")

class Human(Pilot, Wizard):
    pass

Human().fly()           # captain speaking. The class written first in the parentheses wins
Wizard.fly(Human())     # up!
```

Change only the order, to `class Human(Wizard, Pilot)`, and the same call prints `up!`. There is no error and no warning.

| | Python | Rust |
|---|---|---|
| `x.fly()` when two clash | The one earlier in the MRO | `E0034`. Does not compile |
| The class's own method | First of all | First of all (the same) |
| Choosing a particular one | `Wizard.fly(x)` | `Wizard::fly(&x)` |
| Calling the next one in order | `super().fly()` | None. Call the trait by name |

**A supertrait resembles inheriting an abstract base class, but points the other way.** Inherit in `class OutlinePrint(Displayable)` and the implementation of `Displayable` comes along. `trait OutlinePrint: Display` gives no implementation. It only demands that you implement `Display` separately.

**Adding a method to someone else's class.** Python has two ways.

```python
class Tags(list):                       # inheritance
    def __str__(self):
        return "[" + ", ".join(self) + "]"
```

The other is monkey patching, which changes the class while running. It does not work on built-ins such as `list`. Rust's orphan rule prevents this sort of thing from the start. Two libraries never clash by each implementing the same trait for the same type.

A `Tags` made by inheritance is still a `list`, so `tags + tags` works too. The result is not a `Tags` but a plain `list`, and `__str__` is silently gone. Rust's newtype **is not** a `Vec`. An operation you did not open does not compile.

**What a Python developer should watch for.**

- The order in which `impl Trait for X` is written, or in which things are `use`d, means nothing. Do not try to control what is called through order.
- If you wrap something in a newtype and then use `.0` all over, you were trying to use it like inheritance. Make the methods you need on the newtype itself.
