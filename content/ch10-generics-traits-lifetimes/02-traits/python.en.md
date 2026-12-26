The closest things to a trait in Python are `abc.ABC` and `typing.Protocol`. Special methods such as `__str__` and `__lt__` play the same part: a promise that "with a method of this name, this feature works".

| Task | Python | Rust |
|---|---|---|
| Define the promise | `class Summary(ABC):` with `@abstractmethod` | `trait Summary { fn author(&self) -> String; }` |
| Declare that the promise is kept | written in the class definition: `class Post(Summary):` | written **outside** the type definition: `impl Summary for Post` |
| A required method is left out | `TypeError` when an instance is made | does not compile |
| A default implementation | an ordinary method of the base class | a default method |
| Printing with `{}` | `__str__` | `Display` |
| Output for developers | `__repr__` | `Debug` (`{:?}`) |
| `==`, `<` | `__eq__`, `__lt__` | `PartialEq`, `PartialOrd` |
| Generating them | `@dataclass(order=True)` | `#[derive(PartialEq, PartialOrd)]` |

The biggest difference is **where the implementation is written.** A Python class states what it inherits inside its own definition. A base class cannot be added to a class that already exists. Rust's `impl Summary for Post` stands apart from the definition of `Post`, so a trait you made can be implemented for someone else's type, such as `i32` or `Vec<i32>`.

```rust
trait Describe {
    fn describe(&self) -> String;
}

impl Describe for Vec<i32> {
    fn describe(&self) -> String {
        format!("{} items", self.len())
    }
}
```

In Python, `list.describe = ...` is a `TypeError`: a method cannot be attached to a built-in type. It can be attached to a class you wrote (monkey patching), and when two modules attach the same name, whichever ran later wins. Rust makes that clash impossible by forbidding an implementation when the trait and the type both belong to someone else.

`@dataclass(order=True)` and `derive(PartialOrd)` behave alike. Both compare fields in the order written. `Player("ann", 90) > Player("bob", 10)` is false in both languages, because the name is compared first.

There is no inheritance. A Rust struct does not inherit from another struct, and a trait has no fields. Common fields that would sit in a Python base class are written in each struct in Rust, and only the common behaviour goes into a trait's default method.
