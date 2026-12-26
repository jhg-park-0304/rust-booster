Python에도 `Enum`과 `match`가 있습니다. 모양은 비슷하지만 **빠뜨린 경우를 아무도 확인해 주지 않습니다.**

```python
from enum import Enum

class Light(Enum):
    RED = 1
    YELLOW = 2
    GREEN = 3

def seconds(light):
    match light:
        case Light.RED:
            return 30
        case Light.GREEN:
            return 45

print(seconds(Light.YELLOW))    # None. 에러는 없다
```

같은 코드가 Rust에서는 컴파일되지 않습니다.

| | Python | Rust |
|---|---|---|
| 빠뜨린 경우 | 맞는 `case`가 없으면 그냥 지나간다. 함수는 `None`을 돌려준다 | 컴파일 에러. 빠진 variant의 이름을 알려 준다 |
| variant 추가 | 기존 `match`는 그대로 실행된다 | 그 enum을 `match`하는 모든 곳이 컴파일 에러 |
| variant가 가진 데이터 | `Enum`의 값은 고정된 상수다. 값마다 다른 데이터를 담을 수 없다 | `Circle(u32)`, `Rect { width, height }`처럼 variant마다 다르게 담는다 |
| 여러 종류 중 하나 | class 여러 개와 `isinstance`, 또는 `dict`의 `"type"` 키 | enum 하나 |
| 데이터 꺼내기 | 언제든 `obj.radius`. 없으면 실행 중 `AttributeError` | 그 variant의 arm 안에서만 |

Python에서 "도형은 원이거나 사각형"을 표현할 때는 보통 class를 여러 개 만들고 `isinstance`로 나눕니다. 새 class를 추가했을 때 `isinstance`로 나누는 곳을 전부 찾아 고치는 일은 사람의 몫입니다. type checker와 `assert_never`를 쓰면 일부를 잡을 수 있지만 실행에는 영향이 없습니다.

Rust에서는 이것이 언어의 기본 동작입니다. 그래서 Rust 코드에는 `bool`이나 문자열 대신 enum으로 상태를 표현한 곳이 많고, 리뷰에서도 "이 `match`가 모든 경우를 직접 적었는가"를 봅니다.
