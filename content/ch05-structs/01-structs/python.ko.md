Python에서 struct에 가장 가까운 것은 `@dataclass`입니다. 가장 큰 차이는 **field 목록이 고정되어 있고, 컴파일러가 그것을 검사한다**는 점입니다.

```python
from dataclasses import dataclass

@dataclass
class User:
    name: str
    active: bool

user = User("ferris", True)
user.actve = False      # 오타. 에러 없이 새 attribute가 생긴다
print(user.active)      # True
```

Rust에서 `user.actve = false;`는 "그런 field가 없다"는 컴파일 에러입니다.

| | Python | Rust |
|---|---|---|
| field 목록 | 실행 중에 늘어날 수 있다 | 정의에 있는 것뿐이다. 오타는 컴파일 에러 |
| field를 빼고 생성 | 그 줄이 실행될 때 `TypeError` | 컴파일 에러 |
| 기본값 | `active: bool = True` | 정의에 적을 수 없다 |
| 일부만 바꾼 사본 | `dataclasses.replace(u, name="crab")`. 원본은 그대로다 | `User { name, ..u }`. 원본의 `String` field는 move된다 |
| 변경 금지 | `@dataclass(frozen=True)`. class 단위 | `let`과 `let mut`. binding 단위 |
| 단위를 구분하는 타입 | `NewType("Meters", float)`. type checker만 본다 | `struct Meters(f64);`. 섞으면 컴파일 에러 |

Python 객체의 attribute는 다른 객체를 가리키는 reference입니다. 그래서 객체 두 개가 같은 list를 함께 가리킬 수 있습니다. Rust struct의 field는 값을 **소유**하므로, struct 두 개가 같은 `String`을 함께 가질 수 없습니다. `..base`가 복사가 아니라 move인 이유가 이것입니다.

`NewType`으로 만든 `Meters`와 `Seconds`는 순서를 바꿔 넘겨도 Python 프로그램이 그대로 실행됩니다. type checker를 돌리지 않으면 아무도 알려 주지 않습니다. Rust에서는 컴파일이 곧 그 검사입니다.
