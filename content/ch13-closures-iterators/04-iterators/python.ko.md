Python의 iterator protocol과 거의 같습니다. `__next__`가 `next`이고, 끝을 알리는 방법만 다릅니다.

| | Python | Rust |
|---|---|---|
| 다음 항목 | `next(it)` | `it.next()` |
| 끝 | `StopIteration` exception | `None` |
| collection에서 iterator 만들기 | `iter(v)` | `v.iter()`, `v.iter_mut()`, `v.into_iter()` |
| 항목 | 객체 그 자체 | `&T`, `&mut T`, `T` 가운데 고른다 |
| `for x in v` 뒤의 `v` | 그대로 쓸 수 있다 | 옮겨져서 쓸 수 없다. `for x in &v`라고 쓴다 |
| 다 쓴 iterator를 다시 쓰기 | 에러 없이 빈 결과가 나온다 | 컴파일되지 않는다 |

**다 쓴 iterator.** Python에서 자주 겪는 버그입니다.

```python
it = iter([1, 2, 3])
total = sum(it)      # 6
count = len(list(it))   # 0. it은 이미 끝까지 갔다
```

에러는 없고 값만 틀립니다. `map`, `filter`, `zip`, generator, 파일 객체가 모두 이렇게 동작합니다.

Rust에서는 `sum`이 iterator를 값으로 가져가므로, 그 뒤에 `it`을 쓰는 줄이 `E0382`로 막힙니다. "한 번만 지나갈 수 있다"는 성질이 ownership으로 표현되어 있습니다.

**`next`를 직접 부른 뒤.** 이것은 두 언어가 같습니다. `next(it)`으로 하나를 꺼낸 뒤의 `for x in it`은 둘째 항목부터 돕니다. Rust에서도 `it.next()` 뒤의 `for`와 `sum`은 남은 항목만 봅니다. 컴파일러는 이것을 막지 않습니다. 의도한 것일 수 있기 때문입니다.

**항목의 타입을 고른다.** Python의 `for x in items`에서 `x`는 언제나 list 안의 그 객체입니다. `x.total += 1`은 원본을 바꾸고, `x = 0`은 아무것도 바꾸지 않습니다. Rust에서는 읽을 것인지(`iter`), 바꿀 것인지(`iter_mut`), 가져갈 것인지(`into_iter`)를 iterator를 만들 때 정합니다.
