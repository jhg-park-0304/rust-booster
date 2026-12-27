Python의 closure는 주변 변수를 언제나 **공유**합니다. 빌리는 것과 가져가는 것의 구별이 없고, closure와 바깥 코드가 같은 변수를 아무 때나 읽고 씁니다.

| | Python | Rust |
|---|---|---|
| 바깥 변수를 읽는다 | 그냥 된다 | `&`로 capture한다. 바깥에서도 읽을 수 있다 |
| 바깥 변수에 대입한다 | `nonlocal count`가 필요하다 | `&mut`로 capture한다. closure가 쓰이는 동안 바깥에서는 못 쓴다 |
| 바깥 list를 바꾼다 | `items.append(x)`. 선언 없이 된다 | 위와 같다. `&mut` capture |
| 값을 closure에 넣어 둔다 | `lambda i=i: ...`의 기본 인자 | `move` |
| thread에 넘긴다 | 모든 것이 공유된다 | `move`가 없으면 `E0373` |

**loop 안에서 만든 closure.** Python에서 자주 걸리는 문제입니다.

```python
fs = [lambda: i for i in range(3)]
[f() for f in fs]        # [2, 2, 2]

fs = [lambda i=i: i for i in range(3)]
[f() for f in fs]        # [0, 1, 2]
```

lambda들이 변수 `i` 하나를 공유하고, 호출될 때 `i`는 이미 2입니다. `i=i`는 만드는 순간의 값을 closure 안에 넣어 두는 기법입니다.

Rust에서는 같은 일을 `move`가 합니다. `move` 없이는 컴파일되지 않으므로 `[2, 2, 2]` 같은 결과는 나올 수 없습니다.

```rust
let fs: Vec<_> = (0..3).map(|i| move || i).collect();   // 0, 1, 2
```

**반대 방향의 실수.** Python에서 `nonlocal`을 빠뜨리면 안쪽 함수의 대입은 새 지역 변수를 만들고 바깥 값은 그대로입니다. Rust에서 그와 닮은 것이 `move`와 `Copy` 값의 조합입니다. `move` closure 안에서 정수를 바꾸면 closure가 가진 복사본만 바뀝니다. 두 언어 모두 에러 없이 "카운터가 올라가지 않는다"로 나타납니다.
