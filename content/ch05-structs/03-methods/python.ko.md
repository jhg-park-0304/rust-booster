Python도 method의 첫 매개변수로 `self`를 직접 적습니다. 모양은 같지만, Python의 `self`는 **언제나 수정할 수 있는 reference** 한 종류뿐입니다.

```python
class Ticket:
    def __init__(self, code):
        self.code = code

    def redeem(self):
        return self.code

ticket = Ticket("A-17")
print(ticket.redeem())
print(ticket.redeem())      # 두 번째도 된다. 막으려면 flag를 두고 실행 중에 검사해야 한다
```

Rust에서 `fn redeem(self)`로 쓰면 두 번째 호출은 컴파일 에러입니다.

| | Python | Rust |
|---|---|---|
| method가 객체를 바꾸는가 | 본문을 읽어야 안다 | `&self`면 못 바꾼다. `&mut self`면 바꿀 수 있다 |
| 한 번만 호출할 수 있는 method | flag와 실행 중 검사 | `self`를 받으면 컴파일러가 막는다 |
| instance를 만드는 방법 | `__init__` 하나. `Ticket(...)` | 평범한 함수. `Ticket::new(...)`, 이름을 여러 개 둘 수 있다 |
| instance 없이 호출하는 함수 | `@staticmethod`, `@classmethod`. instance로도 호출된다 | associated function. `Type::f()`로만 호출한다 |
| 정의에 없는 attribute | method 안에서 `self.x = ...`로 언제든 생긴다 | struct 정의에 있는 field뿐이다 |

Python의 class를 읽을 때는 "이 method가 `self`의 무엇을 바꾸는가"를 본문에서 찾아야 합니다. Rust에서는 그 답의 절반이 시그니처에 있습니다. `&self`인 method는 건너뛰고 `&mut self`와 `self`인 method만 읽으면, 값을 바꿀 수 있는 method를 전부 본 것입니다.

Python의 `__init__`은 객체가 만들어진 **뒤에** attribute를 하나씩 채웁니다. 그래서 일부만 채워진 객체가 잠깐 존재하고, 빠뜨린 attribute는 나중에 `AttributeError`로 드러납니다. Rust의 `new`는 `Self { ... }`로 모든 field를 한 번에 채운 값을 돌려주므로, 반쯤 만들어진 instance가 없습니다.
