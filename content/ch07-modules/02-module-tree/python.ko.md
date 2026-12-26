Python에서는 `import`가 파일을 찾습니다. Rust에서는 그 일을 `mod`가 하고, 한 번만 합니다.

```python
# main.py 옆에 greet.py가 있으면 이것으로 끝난다
import greet
print(greet.hello("Ferris"))
```

같은 배치의 Rust crate는 `main.rs`에 `mod greet;`가 없으면 컴파일되지 않습니다.

| | Python | Rust |
|---|---|---|
| 파일이 프로그램에 들어오는 때 | 누군가 `import`하는 순간. 실행 중에 찾는다 | 부모 module에 `mod` 선언이 있을 때. 컴파일할 때 정해진다 |
| 적는 횟수 | 쓰는 파일마다 `import` | `mod`는 crate 전체에서 한 번, `use`는 쓰는 파일마다 |
| 디렉터리 자신의 코드 | `shapes/__init__.py` | `shapes/mod.rs` 또는 옆의 `shapes.rs` |
| 쓰이지 않는 파일의 에러 | `import`되기 전까지 드러나지 않는다 | 선언되지 않으면 드러나지 않는다. 선언되면 아무도 쓰지 않아도 컴파일된다 |
| 서로 가져오기 | `a`가 `b`를, `b`가 `a`를 `from ... import`하면 `ImportError`가 날 수 있다 | 한 crate 안의 module은 서로를 자유롭게 가리킨다 |

마지막 줄의 차이는 방식의 차이에서 옵니다. Python의 `import`는 그 파일을 **실행**하는 일이라 순서가 있습니다. Rust는 `mod` 선언을 따라 crate 전체를 먼저 모은 뒤 한꺼번에 컴파일하므로 순서가 없습니다.

Python 습관에서 가장 자주 나오는 실수는 `mod`를 `import`처럼 쓰는 것입니다. `config`를 쓰는 파일마다 `mod config;`를 적으면, Rust는 그때마다 그 파일의 **자식** module을 새로 만들려고 하고 파일을 찾지 못합니다. 쓰는 쪽에서는 `use crate::config;`를 적습니다.
