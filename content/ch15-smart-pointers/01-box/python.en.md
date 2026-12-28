Python has nothing that corresponds to `Box`, because it has no need for one. **Every value in Python is already on the heap, and a variable always holds its address.** What Rust does by choice with `Box`, Python does for every value, always.

| | Python | Rust |
|---|---|---|
| Where a value lives | always on the heap | on the stack by default. On the heap with `Box`, `Vec`, `String` |
| What a variable holds | always an address | the value itself. An address for `Box<T>` and `&T` |
| `b = a` | one more name for the same object | a `Box` is moved. `a` cannot be used |
| A type that holds itself | just works | needs a `Box` |

This is **why recursive types are no problem in Python.**

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

n = Node(1, Node(2, Node(3)))
n.next.next.value        # 3
```

`self.next` does not contain another whole `Node`. It contains its address. That is the same structure as Rust's `Cons(i32, Box<List>)`, and Rust only asks that the indirection be written in the type.

**Assignment means something different.**

```python
a = [1, 2, 3]
b = a
b.append(4)
a          # [1, 2, 3, 4]
a is b     # True
```

In Python `a` and `b` point at the same list together. In Rust `let b = a;` moves the `Box`, so `a` can no longer be used, and there is always exactly one owner pointing at the value on the heap. To have several point at it together, as in Python, you need `Rc<T>` (15.4), and to change the value as well you need `RefCell<T>` on top (15.5). What Python gives by default, Rust has you pick one piece at a time.
