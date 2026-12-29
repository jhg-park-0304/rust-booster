A method call in Python is always dynamic dispatch. In Rust static is the default, and dynamic happens only where `dyn` is written.

| | Python | Rust |
|---|---|---|
| the function `x.draw()` calls | always looked up at run time | fixed at compile time by default. Looked up at run time only with `dyn` |
| how it is looked up | by name, through the object's `__dict__`, its class and the parent classes in turn | an address read from a fixed slot of a vtable |
| if it is not found | `AttributeError` | does not happen. The check was finished at compile time |
| how the cost is chosen | it is not | by choosing between generics (static) and `dyn` (dynamic) |
| the type a function returns | anything, and it may differ per call | has to be one. If it must differ, `Box<dyn Trait>` or an enum |

**Python has no choice to make.**

```python
def show(item):
    print(item.draw())

show(Button("OK"))
show(SelectBox(["yes", "no"]))
```

There is one `show`, and `item.draw()` looks `draw` up by name in the class of `item` every time it runs. Rust's `fn show(item: &dyn Draw)` is the closest to this. `fn show<T: Draw>(item: &T)` is different. The compiler makes `show::<Button>` and `show::<SelectBox>` separately, and the call to `draw` in each already knows which function it is. This is the side that is unfamiliar to a Python developer.

**The type a function returns.**

```python
def parse(word):
    if word == "-":
        return Divider()
    return Button(word)
```

In Python this is ordinary code. Written in Rust as `fn parse(word: &str) -> impl Draw`, it is `E0308`. `impl Draw` is "**some one type** that implements `Draw`", and that type has to be settled as one at compile time, because the caller needs the size to put the return value on its stack. To return a type that differs at run time, `Box<dyn Draw>` fixes the size at one pointer (two, to be exact).

**There is no "object with every method".** A Python object may have any method, and a call looks it up by name. A Rust trait object can have only the methods that fit in a vtable. A trait with a method that returns `Self`, or a generic method, cannot be used as `dyn` (`E0038`). To do "return a new value of the same type", like Python's `copy.copy(x)`, with trait objects, the returned type has to be erased as well, as in `fn boxed_clone(&self) -> Box<dyn Shape>`.

**What a Python developer should watch for.** There is no need to think "`dyn` is slow like Python". Python's dispatch searches dictionaries by name, and Rust's dynamic dispatch reads one address from a table. The costs are of different sizes. Nor is it "generics are always better". Generics make one copy of the code per type, and cannot mix different types in one collection.
