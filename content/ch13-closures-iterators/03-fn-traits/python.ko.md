Python에는 이 구별이 없습니다. 호출할 수 있는 것은 모두 같은 종류이고, 몇 번 불러도 되는지는 타입에 적혀 있지 않습니다.

| | Python | Rust |
|---|---|---|
| callback의 타입 | `Callable[[int], int]` 하나 | `Fn`, `FnMut`, `FnOnce` 가운데 하나 |
| 한 번만 불러야 하는 callback | 문서에 적는다. 두 번 부르면 실행 중에 문제가 난다 | `FnOnce`. 두 번 부르면 컴파일되지 않는다 |
| 상태를 바꾸는 callback | 구별하지 않는다 | `FnMut`. 받는 쪽이 `Fn`을 요구하면 넘길 수 없다 |
| 정렬 기준 | `items.sort(key=lambda r: r.width)` | `items.sort_by_key(\|r\| r.width)` |

**"한 번만"이 타입에 들어간다.** Python에서 한 번만 써야 하는 것은 흔합니다. 한 번 읽으면 비는 iterator, 두 번 닫으면 안 되는 연결, 결과를 한 번만 넘겨야 하는 callback이 그렇습니다. 지키는 것은 호출하는 사람의 몫입니다.

```python
def run(make):
    first = make()
    second = make()   # make가 자원을 넘겨주는 함수였다면 여기서 문제가 난다
```

Rust에서는 closure가 값을 밖으로 넘겨주는 순간 그 closure는 `FnOnce`만 되고, 두 번째 호출은 컴파일 에러입니다. 반대로 함수가 `impl FnOnce()`를 받는다고 적으면 "많아야 한 번 부른다"는 약속이 signature에 남습니다.

**읽는 방향.** Python에서 callback을 받는 함수를 볼 때는 구현을 읽어야 몇 번, 언제 부르는지 알 수 있습니다. Rust에서는 bound를 먼저 봅니다. `FnOnce`면 많아야 한 번, `FnMut`이면 여러 번 부를 수 있고 호출 사이에 상태가 이어질 수 있습니다. `Fn`이면 여러 번 불러도 closure 쪽 상태가 바뀌지 않습니다.
