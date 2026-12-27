Python에도 closure가 있습니다. `lambda`와 함수 안의 `def`가 둘 다 주변 변수를 씁니다. 다른 것은 세 가지입니다.

| | Python | Rust |
|---|---|---|
| 이름 없는 함수 | `lambda x: x + 1`. 식 하나만 쓸 수 있다 | `\|x\| x + 1`. `{ ... }` 안에 여러 문장을 쓸 수 있다 |
| 함수 안의 함수 | 안쪽 `def`가 바깥 변수를 쓴다 | 안쪽 `fn`은 바깥 지역 변수를 쓸 수 없다. closure만 쓴다 |
| 인자 타입 | 호출마다 달라도 된다 | 처음 쓰일 때 하나로 고정된다 |
| 필요할 때만 계산하는 기본값 | `d.get(key, load())`는 `load()`를 언제나 실행한다 | `unwrap_or(load())`도 언제나 실행한다. `unwrap_or_else(\|\| load())`는 필요할 때만 |

**이름을 언제 찾는가.** Python의 closure는 변수의 **이름**을 기억하고, 호출될 때 그 이름의 현재 값을 찾습니다.

```python
base = 10
add_base = lambda x: x + base
base = 100
add_base(1)   # 101
```

Rust의 closure는 정의될 때 **그 변수 자체**에 묶입니다. 아래에서 `let base = 100;`은 같은 이름의 새 변수를 만드는 shadowing이고, closure는 원래 변수를 계속 봅니다.

```rust
let base = 10;
let add_base = |x| x + base;
let base = 100;
add_base(1)   // 11
```

shadowing이 아니라 `let mut base`를 만들고 `base = 100;`으로 값을 바꾸려 하면, closure가 `base`를 빌리고 있어서 컴파일되지 않습니다. 다음 단원의 내용입니다. 어느 쪽이든 Python에서처럼 closure의 결과가 모르는 사이에 바뀌는 일은 생기지 않습니다.

**먼저 계산되는 인자.** `value or load()`나 `value if value is not None else load()`는 Python에서 필요할 때만 `load()`를 부릅니다. 함수 인자로 넘기는 순간 그 성질이 사라지는 것은 두 언어가 같습니다. Rust에서는 그 자리에 `||`를 붙여 closure로 만드는 것이 관용입니다.
