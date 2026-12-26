Python에서 exception은 아무것도 쓰지 않아도 위로 올라갑니다.

```python
def add(a, b):
    x = int(a)
    y = int(b)
    return x + y
```

`int(a)`가 실패하면 `add`는 거기서 끝나고 `ValueError`가 호출한 쪽으로 갑니다. 코드에는 그 사실이 보이지 않습니다. 어느 줄이 함수를 중간에 끝낼 수 있는지 알려면 호출하는 함수를 모두 알아야 합니다.

Rust에서 같은 동작을 하려면 줄마다 `?`를 적습니다.

```rust
fn add(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x = a.parse::<i32>()?;
    let y = b.parse::<i32>()?;
    Ok(x + y)
}
```

| | Python | Rust |
|---|---|---|
| 에러를 위로 넘긴다 | 아무것도 쓰지 않는다 | `?` |
| 함수가 중간에 끝날 수 있는 줄 | 거의 모든 줄 | `?`, `return`, panic할 수 있는 줄 |
| 함수가 실패할 수 있다는 표시 | 없다 | 반환 타입의 `Result` |
| 에러에 설명을 더해 넘긴다 | `raise AppError(...) from e` | `match`로 새 에러를 만든다 |
| 끝까지 아무도 잡지 않으면 | traceback, 종료 코드 1 | `main`이 `Err`로 끝난다. `Error: ...` 한 줄, 종료 코드 1 |

하나는 같고 하나는 다릅니다.

**같은 점:** 둘 다 되돌리지 않습니다. Python에서 `balance -= amount` 다음 줄이 exception을 내면 `balance`는 줄어든 채로 남습니다. Rust에서 `?`로 돌아갈 때도 같습니다. Rust에서는 그 자리에 `?`가 보이므로 찾기가 쉽습니다.

**다른 점:** Python의 traceback은 어느 파일 몇 번째 줄에서 실패했는지 자동으로 알려 줍니다. Rust의 `Result`는 값일 뿐이라 위치를 기억하지 않습니다. `Error: ParseIntError { kind: InvalidDigit }`만 보고는 어떤 입력의 어떤 항목이 틀렸는지 알 수 없습니다. 필요한 정보는 에러를 만드는 쪽이 에러 값에 넣어야 합니다.
