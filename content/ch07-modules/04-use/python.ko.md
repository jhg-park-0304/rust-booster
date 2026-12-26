`use`는 Python의 `from ... import ...`와 모양이 비슷하지만, 파일을 찾지 않는다는 점과 이름 충돌을 다루는 방식이 다릅니다.

| Python | Rust | 차이 |
|---|---|---|
| `from shapes.circle import area` | `use shapes::circle::area;` | Rust의 `use`는 파일을 읽지 않는다. `mod`가 먼저 있어야 한다 |
| `from shapes import circle` | `use shapes::circle;` | |
| `from shapes.circle import area as circle_area` | `use shapes::circle::area as circle_area;` | |
| `from shapes.circle import *` | `use shapes::circle::*;` | Rust는 `pub`인 이름만 가져온다 |
| `__init__.py`의 `from .core import Thing` | `lib.rs`의 `pub use core::Thing;` | Rust는 `pub`이 있어야 바깥에 보인다 |

```python
from circle import area
from square import area     # 앞의 area를 조용히 덮어쓴다
```

같은 코드가 Rust에서는 컴파일 에러(E0252)입니다. 한 module에 같은 이름을 두 번 만들 수 없습니다.

두 번째 차이는 **가져온 이름이 다시 밖으로 나가는가**입니다. Python에서는 `main.py`가 `from fmt import money`를 하면 다른 파일이 `main.money`로 그 이름을 쓸 수 있습니다. import한 이름이 그 module의 공개된 이름이 됩니다. Rust에서 `use`로 만든 이름은 private입니다. 밖으로 내보내려면 `pub use`라고 따로 적어야 합니다.

그래서 Rust에서는 "이 module이 밖에 내보내는 이름"을 `pub` 표시만 보고 셀 수 있습니다. Python에서는 `__all__`을 적어 두지 않으면 알기 어렵습니다.
