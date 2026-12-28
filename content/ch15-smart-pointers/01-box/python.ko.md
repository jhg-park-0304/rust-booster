Python에는 `Box`에 해당하는 것이 없습니다. 필요가 없기 때문입니다. **Python의 모든 값은 이미 heap에 있고, 변수는 언제나 그 주소를 담습니다.** Rust에서 `Box`로 골라서 하는 일을 Python은 모든 값에 대해 항상 합니다.

| | Python | Rust |
|---|---|---|
| 값이 있는 곳 | 언제나 heap | 기본은 stack. `Box`, `Vec`, `String`을 쓰면 heap |
| 변수가 담는 것 | 언제나 주소 | 값 자체. `Box<T>`와 `&T`일 때 주소 |
| `b = a` | 같은 객체를 가리키는 이름이 하나 더 생긴다 | `Box`는 옮겨진다. `a`는 쓸 수 없다 |
| 자기 자신을 담는 타입 | 그냥 된다 | `Box`가 필요하다 |

**recursive type이 Python에서는 문제가 되지 않는 이유**가 여기에 있습니다.

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

n = Node(1, Node(2, Node(3)))
n.next.next.value        # 3
```

`self.next`에는 다른 `Node`가 통째로 들어 있는 것이 아니라 그 주소가 들어 있습니다. Rust의 `Cons(i32, Box<List>)`와 같은 구조이고, Rust에서는 그 간접 참조를 타입에 적어야 할 뿐입니다.

**대입의 뜻이 다릅니다.**

```python
a = [1, 2, 3]
b = a
b.append(4)
a          # [1, 2, 3, 4]
a is b     # True
```

Python에서는 `a`와 `b`가 같은 list를 함께 가리킵니다. Rust에서 `let b = a;`는 `Box`를 옮기므로 `a`는 더 이상 쓸 수 없고, heap의 값을 가리키는 owner는 언제나 하나입니다. Python처럼 여럿이 함께 가리키게 하려면 `Rc<T>`를 써야 하고(15.4), 그 값을 바꾸려면 `RefCell<T>`까지 필요합니다(15.5). Python에서 기본으로 주어지는 것을 Rust에서는 하나씩 골라서 씁니다.
