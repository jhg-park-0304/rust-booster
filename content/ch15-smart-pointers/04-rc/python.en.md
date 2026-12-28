Every object in CPython already behaves like an `Rc`. What is the default in Python is a tool you choose in Rust.

| | Python (CPython) | Rust |
|---|---|---|
| Several owners | every object. `b = a` is enough | only a value wrapped in `Rc<T>`. You have to write `Rc::clone(&a)` |
| The count | on every object. `sys.getrefcount` | only on an `Rc`. `Rc::strong_count` |
| When the count reaches 0 | the object is cleaned up | the value is cleaned up. `Drop` is called |
| Changing a shared value | just works | not allowed. `E0596`. `RefCell` is needed separately |
| Passing to another thread | just works | not with `Rc`. `E0277`. Use `Arc` |
| Reference cycles | the gc finds and cleans them up separately | never cleaned up. They have to be broken with `Weak` |

**What `b = a` does.**

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a, a is b)    # [1, 2, 3, 4] True
```

Python's `b = a` does what Rust's `let b = Rc::clone(&a);` does. One more name is attached to the same object, and the count goes up by 1. The difference is that in Rust this is **written down** in the code. Writing only `let b = a;` is a move, not sharing, and `a` cannot be used any more.

**Looking at the count directly.**

```python
import sys

x = []
print(sys.getrefcount(x))   # 2
y = x
print(sys.getrefcount(x))   # 3
del y
print(sys.getrefcount(x))   # 2
```

`getrefcount` counts the argument it received as one too, so it starts at 2, not 1. `Rc::strong_count(&a)` takes a reference, so nothing is added, and with one owner it is `1`.

**Two restrictions Python does not have.** In Python anyone can change a shared list, and `b.append(4)` changing `a` above is an example. It is convenient, and it is also the cause of bugs where you hunt for "who changed this list?" Rust's `Rc<T>` allows sharing and in exchange stops changes. If it has to change, the type has to say `Rc<RefCell<T>>`, and then the fact that "this value can be changed from several places" shows in the type.

Threads are the same. In Python any object can be passed to another thread, and the interpreter takes care of raising and lowering counts safely. Rust makes you pay that cost only where it is needed. Within one thread you use the cheap `Rc`, and between threads you use `Arc`, which handles the count atomically. Choosing wrongly does not compile.

**What a Python developer should watch for.** It is easy to put `Rc` everywhere in order to share everything the way Python does. In Rust, far more cases are solved with one owner and `&` borrows. `Rc` is the tool to take out when it is clear that "who will use this last cannot be decided at compile time".
