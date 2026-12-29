Python은 class와 상속이 중심인 언어입니다. Rust는 같은 목적을 다른 부품으로 나눠 놓았습니다.

| | Python | Rust |
|---|---|---|
| 데이터와 동작 | `class` 하나에 함께 | `struct`와 `impl`로 나뉜다 |
| 감추기 | 관례. `_name`은 "건드리지 마세요"라는 표시일 뿐이다 | 규칙. `pub`이 없으면 module 밖에서 컴파일되지 않는다 (`E0616`) |
| 감추는 경계 | class | module |
| 상속 | `class Dog(Animal)`. field와 method를 모두 물려받는다 | 없다 |
| 코드 공유 | 부모 class, mixin | trait의 default method. field는 공유하지 못한다 |
| 부모의 구현 부르기 | `super().render()` | 없다. 덮어쓰면 default 구현은 그 타입에서 부를 수 없다 |
| 다형성 | duck typing. method가 있으면 된다. 없으면 실행 중에 `AttributeError` | trait. 구현하지 않은 타입을 넘기면 컴파일되지 않는다 |

**감추기가 규칙이 된다.**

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
scores._list.append(90)     # 실행된다. _average는 이제 틀린 값이다
```

밑줄은 약속일 뿐이어서, 누군가 `_list`를 직접 바꿔도 Python은 막지 않습니다. `__list`로 이름을 바꿔도 `_AveragedCollection__list`로 닿을 수 있습니다. Rust에서는 같은 줄이 `E0616`으로 컴파일되지 않습니다. 그래서 Rust 코드를 리뷰할 때는 "이 field가 `pub`인가"가 곧 "이 값을 누가 바꿀 수 있는가"의 답입니다.

**상속이 둘로 갈라진다.**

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

이 Python 코드에서 `Report`는 두 가지 일을 합니다. `render`의 코드를 물려주고, `Outage`를 `Report`로 다룰 수 있게 합니다. Rust의 trait도 default method로 첫째를 하고, trait bound와 trait object로 둘째를 합니다. 달라지는 것은 둘입니다.

- **`title`이 없으면 컴파일되지 않습니다.** Python에서는 `Report().render()`가 실행 중에 `AttributeError`를 냅니다. Rust의 trait은 `fn title(&self) -> String;`을 요구하고, 구현하지 않으면 `E0046`입니다.
- **field를 물려주지 못합니다.** Python의 부모 class는 `__init__`에서 `self.name`을 만들어 자식에게 물려줍니다. Rust의 trait에는 field가 없습니다. default method가 이름이 필요하면 `fn name(&self) -> &str;`을 요구하고, 각 타입이 자기 field로 답합니다.

**`isinstance`가 없다.** Python에서는 `isinstance(dog, Animal)`이 참이고, `Dog`를 `Animal`을 받는 함수에 넘길 수 있습니다. Rust에서 `Dog`가 `animal: Animal`을 field로 갖는 것은 Python의 `self.animal = Animal(...)`과 같습니다. 상속이 아니라 composition입니다. `Dog`를 `Animal` 자리에 넣을 수 없고, 공통으로 다루려면 둘이 같은 trait을 구현해야 합니다.

**Python 개발자가 조심할 점.** class 계층을 그대로 옮기려고 "base struct"를 만들고 그것을 field로 품게 하는 설계가 나오기 쉽습니다. Rust에서는 먼저 "공통으로 필요한 것이 동작인가, 데이터인가"를 묻습니다. 동작이면 trait, 데이터면 공통 struct를 field로 갖는 composition이고, 종류가 정해져 있으면 enum이 더 단순한 답일 때가 많습니다(18.3).
