A Python list behaves like a list of trait objects from the start. In Rust that is something you choose, and choosing it puts `dyn` in the type.

| | Python | Rust |
|---|---|---|
| different types in one list | always works. `[Button(), SelectBox()]` | works once `Vec<Box<dyn Draw>>` is written. Without it, `E0308` |
| whether an element has `draw` | checked at the call. Without it, `AttributeError` | checked when it is put in. Without it, `E0277` and no compile |
| an element's own methods | called if they exist | cannot be called. Only the methods in the trait (`E0599`) |
| how an interface is written | convention, `typing.Protocol`, `abc.ABC` | `trait` |
| finding the original type | `isinstance(x, Button)` | not there by default |

**The same code, checked at a different time.**

```python
class Button:
    def draw(self):
        return "[OK]"

class SelectBox:
    def draw(self):
        return "<yes|no>"

components = [Button(), SelectBox(), "Hi"]
for component in components:
    print(component.draw())     # AttributeError at the third
```

This Python code prints the first two and then dies at the third element. That a string has no `draw` shows when that line runs. In Rust, putting `Box::new(String::from("Hi"))` into a `Vec<Box<dyn Draw>>` means no program is built. The flexibility of duck typing stays, and "something that is not a duck got mixed in" is known before running.

**Closest to `Protocol`.**

```python
from typing import Protocol

class Draw(Protocol):
    def draw(self) -> str: ...

def run(components: list[Draw]) -> None:
    for component in components:
        print(component.draw())
```

`list[Draw]` corresponds to `Vec<Box<dyn Draw>>`. Two things differ. A Python type hint is checked only when a tool such as mypy is run and has no effect on execution. Rust's types are always checked by the compiler. And a `Protocol` counts a class as implementing it when the methods match, while in Rust `impl Draw for Button` has to be **written**. Happening to have a method of the same name does not make a type a `Draw`.

**Code that branches on `isinstance` goes away.**

```python
for component in components:
    if isinstance(component, Button):
        component.click()
```

In Python it is common to check the type of a value taken from a list and call a method only that type has. With a `Box<dyn Draw>`, `click` cannot be called, because the type was erased. The Rust design is not "ask for the type after taking it out" but "put the needed behavior in the trait". If much has to branch by type, the right tool is an enum and `match`, not trait objects.

**What a Python developer should watch for.** There is no need to make every collection a `Vec<Box<dyn Trait>>` out of Python habit. When the elements are one type, `Vec<T>` is simpler and faster. `dyn` comes out when "several types are mixed" is clear.
