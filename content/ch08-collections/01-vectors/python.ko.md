Python의 `list`와 가장 가까운 타입이 `Vec`입니다. 다른 점은 대부분 "실행 중에 조용히 일어나던 일이 컴파일 에러가 된다"는 쪽입니다.

| | Python `list` | Rust `Vec<T>` |
|---|---|---|
| 담는 타입 | 아무 값이나 섞어 담는다 | 한 타입만. 섞으려면 enum |
| 범위를 벗어난 index | `IndexError` 예외 | panic. `v.get(i)`는 `None` |
| 음수 index | `lst[-1]`은 마지막 요소 | 없다. `v.last()`, `v[v.len() - 1]` |
| 범위를 벗어난 slice | `lst[5:10]`은 조용히 `[]` | `&v[5..10]`은 panic |
| `x = lst[0]` | 같은 객체를 둘이 가리킨다 | `Copy`면 복사, 아니면 컴파일 에러 |
| 순회 중에 수정 | 된다. 결과는 예측하기 어렵다 | 컴파일 에러 |

순회 중 수정이 대표적입니다.

```python
v = [1, 2, 2, 3]
for n in v:
    if n == 2:
        v.remove(n)
print(v)        # [1, 2, 3]. 2가 하나 남는다
```

요소를 지우면 뒤의 요소가 한 칸씩 당겨지는데, loop는 다음 index로 넘어가서 당겨진 요소를 건너뜁니다. 에러는 없습니다. Rust에서는 `for n in &v` 안에서 `v.remove(...)`를 부르는 코드가 컴파일되지 않습니다.

요소를 바꾸는 방법도 다릅니다.

```python
prices = [100, 200, 300]
for p in prices:
    p += 50
print(prices)   # [100, 200, 300]. 바뀌지 않는다
```

Python에서 `p += 50`은 이름 `p`를 새 숫자에 묶을 뿐입니다. Rust에서는 `for p in &mut prices { *p += 50; }`라고 써서 "list 안의 그 자리를 바꾼다"는 것을 코드에 드러냅니다.
