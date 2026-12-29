Python의 list는 처음부터 trait object의 list처럼 동작합니다. Rust에서는 그것을 골라서 쓰고, 고르면 타입에 `dyn`이라고 적힙니다.

| | Python | Rust |
|---|---|---|
| 서로 다른 타입을 한 list에 | 언제나 된다. `[Button(), SelectBox()]` | `Vec<Box<dyn Draw>>`라고 적어야 된다. 적지 않으면 `E0308` |
| 원소가 `draw`를 가졌는지 | 부를 때 확인한다. 없으면 `AttributeError` | 넣을 때 확인한다. 없으면 `E0277`로 컴파일되지 않는다 |
| 원소의 고유한 method | 있으면 불린다 | 부를 수 없다. trait에 있는 method만 (`E0599`) |
| 인터페이스를 적는 방법 | 관례, `typing.Protocol`, `abc.ABC` | `trait` |
| 원래 타입 알아내기 | `isinstance(x, Button)` | 기본으로는 없다 |

**같은 코드, 다른 검사 시점.**

```python
class Button:
    def draw(self):
        return "[OK]"

class SelectBox:
    def draw(self):
        return "<yes|no>"

components = [Button(), SelectBox(), "Hi"]
for component in components:
    print(component.draw())     # 셋째에서 AttributeError
```

이 Python 코드는 앞의 둘을 출력한 뒤 셋째 원소에서 죽습니다. 문자열에 `draw`가 없다는 사실은 그 줄이 실행될 때 드러납니다. Rust에서 `Vec<Box<dyn Draw>>`에 `Box::new(String::from("Hi"))`를 넣으면 프로그램이 만들어지지 않습니다. duck typing의 유연함은 그대로이고, "오리가 아닌 것이 섞였다"는 것을 실행하기 전에 알게 됩니다.

**`Protocol`과 가장 가깝다.**

```python
from typing import Protocol

class Draw(Protocol):
    def draw(self) -> str: ...

def run(components: list[Draw]) -> None:
    for component in components:
        print(component.draw())
```

`list[Draw]`가 `Vec<Box<dyn Draw>>`에 해당합니다. 차이는 둘입니다. Python의 type hint는 mypy 같은 도구를 돌릴 때만 검사되고 실행에는 영향이 없습니다. Rust의 타입은 컴파일러가 언제나 검사합니다. 그리고 `Protocol`은 method만 맞으면 구현한 것으로 치지만, Rust에서는 `impl Draw for Button`이라고 **적어야** 합니다. 우연히 같은 이름의 method가 있다고 `Draw`가 되지 않습니다.

**`isinstance`로 갈라지는 코드가 사라진다.**

```python
for component in components:
    if isinstance(component, Button):
        component.click()
```

Python에서는 list에서 꺼낸 값의 타입을 확인하고 그 타입만의 method를 부르는 일이 흔합니다. `Box<dyn Draw>`에서는 `click`을 부를 수 없습니다. 타입을 지웠기 때문입니다. Rust에서는 "꺼낸 뒤에 타입을 묻는다"가 아니라 "필요한 동작을 trait에 넣는다"로 설계합니다. 타입별로 갈라야 하는 일이 많다면 trait object가 아니라 enum과 `match`가 맞는 도구입니다.

**Python 개발자가 조심할 점.** Python의 습관대로 모든 collection을 `Vec<Box<dyn Trait>>`으로 만들 필요가 없습니다. 원소가 한 타입이면 `Vec<T>`가 더 단순하고 빠릅니다. `dyn`은 "여러 타입이 섞인다"가 분명할 때 꺼냅니다.
