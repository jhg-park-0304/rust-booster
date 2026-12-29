Python의 `typing`에도 짝이 되는 것이 있습니다. 이름은 비슷하지만, Python에서는 type checker를 돌릴 때만 뜻이 있고 실행에는 영향이 없습니다.

| Python | Rust | |
|---|---|---|
| `UserId = int` | `type UserId = u64;` | 별명. 둘 다 아무것도 막지 않는다 |
| `UserId = NewType("UserId", int)` | `struct UserId(u64);` | 구분한다 |
| `NoReturn`, `Never` | `!` | 돌아오지 않는 함수 |
| 해당 없음 | `Sized`, `?Sized` | Python의 값은 모두 pointer 뒤에 있다 |

**`NewType`은 실행 중에는 사라진다.**

```python
from typing import NewType
UserId = NewType("UserId", int)
OrderId = NewType("OrderId", int)

type(UserId(7))              # <class 'int'>
UserId(7) == OrderId(7)      # True
UserId(7) + OrderId(1)       # 8
```

mypy는 `UserId`를 받는 자리에 `OrderId`를 넘기면 알려 줍니다. 하지만 비교와 덧셈은 `int`의 것이 그대로 물려져서 막지 않습니다. Rust의 newtype은 방향이 반대입니다. **아무 연산도 없는 상태에서 시작**하고, `derive(PartialEq)`나 `impl Add`로 필요한 것만 더합니다.

**`!`가 하는 일은 Python에서 눈으로 했다.**

```python
def parse_level(text):
    try:
        return int(text)
    except ValueError as e:
        print(f"bad level {text}: {e}")
    # 여기로 떨어지면 None을 돌려준다
```

`print`만 하고 `sys.exit()`나 `raise`를 빠뜨리면 이 함수는 조용히 `None`을 돌려줍니다. Rust에서는 그 arm의 타입이 `()`라서 컴파일되지 않습니다.

**크기를 모르는 타입이 왜 문제인가.** Python의 변수는 언제나 객체의 주소입니다. 그래서 `"hi"`와 아주 긴 문자열을 같은 변수에 담아도 아무 일이 없습니다. Rust의 변수는 값 자체가 들어가는 자리이므로 크기를 알아야 합니다. `&str`이나 `Box<dyn Trait>`은 "Python처럼 주소를 담겠다"고 직접 쓰는 것입니다.

**Python 개발자가 조심할 점.**

- type hint를 읽기 좋게 만들려고 별명을 쓰던 습관을 id나 단위에 그대로 옮기지 마세요. Rust에서는 진짜 구분을 공짜로 얻을 수 있습니다.
- `raise NotImplementedError`와 `todo!()`는 같은 자리에 씁니다. 둘 다 그 줄이 실행되기 전까지는 아무도 모릅니다.
