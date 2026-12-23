Python은 거의 모든 값을 조건 자리에 둘 수 있습니다. 빈 list, `0`, `""`, `None`은 거짓이고 나머지는 참입니다. Rust에는 이 규칙이 없습니다.

```python
if items:              # 비어 있지 않으면
    ...
while n:               # 0이 될 때까지
    n -= 1
label = "pass" if score >= 60 else "fail"
```

| | Python | Rust |
|---|---|---|
| 조건 자리 | 아무 값 (truthiness) | `bool`만 |
| "비어 있지 않으면" | `if items:` | `if !items.is_empty()` |
| "0이 아니면" | `if n:` | `if n != 0` |
| 조건식 | `a if c else b` | `if c { a } else { b }` |
| 무한 loop | `while True:` | `loop { }` |
| `range(1, 4)` | 1, 2, 3 | `1..4` |
| 끝을 포함 | `range(1, 5)` | `1..=4` |
| 거꾸로 | `reversed(range(3))` | `(0..3).rev()` |
| loop의 결과 | 변수에 담아 두고 `break` | `break value`로 돌려준다 |

`range`와 `..`은 끝을 포함하지 않는다는 점까지 같아서 옮기기 쉽습니다. 조심할 것은 truthiness입니다. Python에서 `if count:`와 `if count > 0:`은 `count`가 음수일 때 다르게 동작하는데, 코드만 봐서는 작성자가 어느 쪽을 뜻했는지 알 수 없습니다. Rust는 항상 풀어서 쓰게 하므로 읽는 사람이 추측할 필요가 없습니다.

Python의 `for ... else`는 Rust에 없습니다.
