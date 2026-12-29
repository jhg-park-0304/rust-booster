Python is a language built around classes and inheritance. Rust splits the same purposes over different parts.

| | Python | Rust |
|---|---|---|
| data and behavior | together in one `class` | split into a `struct` and an `impl` |
| hiding | a convention. `_name` is only a sign saying "do not touch" | a rule. Without `pub`, code outside the module does not compile (`E0616`) |
| boundary of hiding | the class | the module |
| inheritance | `class Dog(Animal)`. Fields and methods are all inherited | none |
| sharing code | parent classes, mixins | a trait's default methods. Fields cannot be shared |
| calling the parent's implementation | `super().render()` | none. Once overridden, the default implementation cannot be called on that type |
| polymorphism | duck typing. Having the method is enough. Without it, `AttributeError` at run time | traits. Passing a type that does not implement one does not compile |

**Hiding becomes a rule.**

```python
class AveragedCollection:
    def __init__(self):
        self._list = []
        self._average = 0.0

    def add(self, value):
        self._list.append(value)
        self._average = sum(self._list) / len(self._list)

scores = AveragedCollection()
scores.add(10)
scores._list.append(90)     # runs. _average is now wrong
```

The underscore is only a promise, so Python does not stop anyone from changing `_list` directly. Renaming it to `__list` still leaves it reachable as `_AveragedCollection__list`. In Rust the same line does not compile: `E0616`. So when reviewing Rust code, "is this field `pub`?" is the answer to "who can change this value?"

**Inheritance splits in two.**

```python
class Report:
    def body(self):
        return "(no details)"

    def render(self):
        return f"[{self.title()}] {self.body()}"

class Outage(Report):
    def __init__(self, minutes):
        self.minutes = minutes

    def title(self):
        return "outage"

    def body(self):
        return f"{self.minutes} min"
```

In this Python code `Report` does two jobs. It hands down the code of `render`, and it lets an `Outage` be handled as a `Report`. A Rust trait does the first with default methods, and the second with trait bounds and trait objects. Two things change.

- **Without `title` it does not compile.** In Python, `Report().render()` raises `AttributeError` at run time. A Rust trait requires `fn title(&self) -> String;`, and not implementing it is `E0046`.
- **Fields cannot be handed down.** A Python parent class makes `self.name` in `__init__` and hands it to its children. A Rust trait has no fields. When a default method needs a name it requires `fn name(&self) -> &str;`, and each type answers with its own field.

**There is no `isinstance`.** In Python `isinstance(dog, Animal)` is true, and a `Dog` can be passed to a function that takes an `Animal`. A Rust `Dog` having `animal: Animal` as a field is the same as Python's `self.animal = Animal(...)`. That is composition, not inheritance. A `Dog` cannot go where an `Animal` is expected, and to handle the two alike, both have to implement the same trait.

**What a Python developer should watch for.** It is easy to carry a class hierarchy over as it is, by making a "base struct" and having other types hold it as a field. In Rust, first ask "is what they have in common behavior, or data?" Behavior means a trait, data means composition with a shared struct as a field, and when the kinds are fixed an enum is often the simpler answer (18.3).
