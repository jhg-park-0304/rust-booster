Python에서는 여러 class를 상속해 이름이 겹치면 **순서(MRO)로** 정합니다. Rust에는 그런 순서가 없고, 모호하면 묻습니다.

```python
class Pilot:
    def fly(self): print("captain speaking")

class Wizard:
    def fly(self): print("up!")

class Human(Pilot, Wizard):
    pass

Human().fly()           # captain speaking. 괄호 안에서 앞에 쓴 class가 이긴다
Wizard.fly(Human())     # up!
```

`class Human(Wizard, Pilot)`로 순서만 바꾸면 같은 호출이 `up!`을 찍습니다. 에러도 경고도 없습니다.

| | Python | Rust |
|---|---|---|
| 둘이 겹칠 때 `x.fly()` | MRO에서 앞에 있는 것 | `E0034`. 컴파일되지 않는다 |
| 자기 class의 method | 가장 먼저 | 가장 먼저 (같다) |
| 특정한 것 고르기 | `Wizard.fly(x)` | `Wizard::fly(&x)` |
| 다음 순서의 것 부르기 | `super().fly()` | 없다. trait을 이름으로 부른다 |

**supertrait은 abstract base class의 상속과 닮았지만 방향이 다르다.** `class OutlinePrint(Displayable)`을 상속하면 `Displayable`의 구현까지 따라옵니다. `trait OutlinePrint: Display`는 구현을 주지 않습니다. `Display`를 따로 구현해 두라는 요구일 뿐입니다.

**남의 class에 method 붙이기.** Python에서는 두 가지 방법을 씁니다.

```python
class Tags(list):                       # 상속
    def __str__(self):
        return "[" + ", ".join(self) + "]"
```

다른 하나는 실행 중에 class를 바꾸는 monkey patching입니다. `list` 같은 built-in에는 되지 않습니다. Rust의 orphan rule은 이런 일을 처음부터 막습니다. 두 library가 같은 타입에 같은 trait을 각자 구현해 부딪히는 일이 없습니다.

상속한 `Tags`는 여전히 `list`이므로 `tags + tags`도 됩니다. 그 결과는 `Tags`가 아니라 보통 `list`라서 `__str__`이 조용히 사라집니다. Rust의 newtype은 `Vec`이 **아닙니다.** 열어 주지 않은 연산은 컴파일되지 않습니다.

**Python 개발자가 조심할 점.**

- `impl Trait for X`를 쓴 순서나 `use`한 순서는 아무 뜻이 없습니다. 어느 것이 불릴지를 순서로 조절하려고 하지 마세요.
- newtype으로 감싼 뒤 `.0`을 곳곳에서 쓰게 된다면, 상속처럼 쓰려고 한 것입니다. 필요한 method를 newtype에 직접 만드세요.
