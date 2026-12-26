Python에도 같은 구분이 관습으로 있습니다. 내부의 가정이 깨졌을 때는 `assert`, 호출한 쪽이 다룰 실패에는 exception입니다. 차이는 Rust에서 이 구분이 **타입에 적힌다**는 것입니다.

| 실패의 종류 | Python | Rust |
|---|---|---|
| 코드의 버그 | `assert`, 또는 잡지 않는 exception | panic |
| 호출한 쪽이 다룰 실패 | `raise ValueError(...)` | `Err(...)` |
| 둘의 구분이 보이는 곳 | 문서와 관습 | 함수의 반환 타입 |

Python에서 값을 확인하는 class는 흔히 이렇게 씁니다.

```python
class Percent:
    def __init__(self, value):
        if value > 100:
            raise ValueError(f"{value} is over 100")
        self.value = value

p = Percent(50)
p.value = 150       # 에러가 없다
```

`__init__`의 확인은 만들 때 한 번만 실행됩니다. 그 뒤에는 누구든 `p.value`를 바꿀 수 있어서, `Percent`를 받은 함수가 값이 100 이하라고 믿을 수 없습니다. 막으려면 `property`나 `frozen=True`인 dataclass를 따로 써야 하고, 그래도 우회할 방법이 남습니다.

Rust에서는 field가 private이면 module 밖의 코드가 값을 바꿀 수도, `new`를 거치지 않고 만들 수도 없습니다. 컴파일되지 않습니다. 그래서 `Percent`를 받는 함수는 확인을 다시 하지 않습니다.

Python의 "먼저 해 보고 실패하면 잡는다"는 습관도 옮길 때 달라집니다.

| Python | Rust |
|---|---|
| `try: n = int(s)` `except ValueError: n = 0` | `let n = s.parse().unwrap_or(0);` |
| `n = int(s)` 그리고 위에서 잡기를 기대한다 | `let n = s.parse()?;` |
| `n = int(s)` 그리고 실패하면 죽어도 된다 | `let n = s.parse().expect("...");` |

Python에서는 둘째와 셋째가 **같은 코드**입니다. 위에서 누가 잡는지에 따라 뜻이 달라집니다. Rust에서는 세 가지가 서로 다른 코드이고, 어느 것을 골랐는지가 그 줄에 보입니다.
