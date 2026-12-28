Python에서는 cycle을 만들어도 대개 문제가 되지 않습니다. reference counting 위에 **cycle을 찾아 정리하는 gc**가 따로 돌기 때문입니다. Rust에는 그 gc가 없습니다.

| | Python (CPython) | Rust |
|---|---|---|
| count가 0이 되면 정리 | 그렇다 | 그렇다 (`Rc`) |
| cycle에 묶인 객체 | gc가 나중에 찾아서 정리한다 | **영영 정리되지 않는다** |
| 약한 참조 | `weakref.ref(obj)` | `Rc::downgrade(&rc)` |
| 약한 참조로 값 얻기 | `w()`가 객체 또는 `None` | `w.upgrade()`가 `Some(rc)` 또는 `None` |
| `None` 확인을 빠뜨리면 | 실행 중에 `AttributeError` | 컴파일되지 않는다 |

**Python은 cycle을 치웁니다.**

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
print("after del")    # 아직 아무것도 정리되지 않았다
gc.collect()          # del p, del q가 출력된다
```

`del p, q` 뒤에 두 객체는 서로를 가리키고 있어서 count가 0이 되지 않습니다. 여기까지는 Rust의 `Rc` cycle과 같습니다. 차이는 그다음입니다. Python의 gc는 "밖에서 닿을 수 없는 cycle"을 찾아서 정리합니다. Rust에는 이 단계가 없으므로 같은 구조가 프로그램이 끝날 때까지 남습니다.

그래서 Python에서 부모와 자식이 서로를 가리키는 tree를 별생각 없이 써 왔다면, Rust에서는 같은 구조를 **어느 쪽이 소유하는지 정해서** 옮겨야 합니다.

**`weakref`가 `Weak`입니다.**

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

`w()`가 Rust의 `w.upgrade()`입니다. 객체가 살아 있으면 돌려주고, 사라졌으면 `None`입니다. Python에서는 `w().name`처럼 확인 없이 쓸 수 있고, 객체가 사라진 뒤라면 실행 중에 `AttributeError`가 납니다. Rust에서는 `upgrade()`가 `Option`을 돌려주므로 `None`을 다루지 않으면 컴파일되지 않습니다.

Python에서 `weakref`는 cache나 observer 목록처럼 "객체를 살려 두고 싶지 않은" 곳에서 가끔 쓰는 도구입니다. Rust에서는 양방향 관계가 있는 자료구조마다 필요합니다. gc가 대신해 주던 일을 타입으로 직접 적는 것입니다.
