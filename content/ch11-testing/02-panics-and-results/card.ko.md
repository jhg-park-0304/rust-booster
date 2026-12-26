## 한 줄 모델

**실패하는 경로도 테스트한다. 방법은 둘이다.** 함수가 panic으로 거절한다면 `#[should_panic]`으로, `Result`로 거절한다면 돌려준 `Err`를 확인합니다.

앞 단원의 규칙은 "panic하지 않으면 통과"였습니다. 이 단원의 두 가지는 그 규칙을 바꿉니다.

| 테스트의 모양 | 통과하는 때 | 실패하는 때 |
|---|---|---|
| `#[test] fn t()` | panic 없이 끝난다 | panic한다 |
| `#[test] #[should_panic] fn t()` | **panic한다** | panic 없이 끝난다 |
| `#[test] fn t() -> Result<(), E>` | `Ok(())`를 돌려준다 | `Err`를 돌려주거나 panic한다 |

## `#[should_panic]`

```rust
pub fn percent(value: u32) -> u32 {
    if value > 100 {
        panic!("percent must be at most 100, got {value}");
    }
    value
}

#[test]
#[should_panic]
fn rejects_150() {
    percent(150);
}
```

이 테스트는 본문의 **어디서든, 어떤 이유로든** panic하면 통과합니다. `percent`의 검사에서 panic했는지, 그 전에 다른 버그로 panic했는지 구별하지 않습니다.

`expected`를 붙이면 panic 메시지를 함께 확인합니다.

```rust
#[test]
#[should_panic(expected = "at most 100")]
fn rejects_150() {
    percent(150);
}
```

| | 통과하는 조건 |
|---|---|
| `#[should_panic]` | 아무 panic |
| `#[should_panic(expected = "at most 100")]` | panic 메시지 **안에** `at most 100`이 들어 있다 |

`expected`는 메시지 전체가 아니라 일부만 적어도 됩니다. 메시지가 다르면 이렇게 실패합니다.

```text
note: panic did not contain expected string
      panic message: "attempt to divide by zero"
 expected substring: "too many scores"
```

## `Result`를 돌려주는 테스트

```rust
#[test]
fn reads_8080() -> Result<(), String> {
    let port = parse_port("8080")?;
    assert_eq!(port, 8080);
    Ok(())
}
```

테스트가 `Result`를 돌려주면 본문에서 `?`를 쓸 수 있습니다. `Err`가 나오면 `?`가 그것을 그대로 돌려주고, 테스트는 실패합니다. 출력에는 `Err` 안의 값이 나옵니다.

```text
---- tests::reads_zero stdout ----
Error: "port 0 is reserved"
```

`#[should_panic]`과 `Result`를 돌려주는 테스트는 함께 쓸 수 없습니다. rustc가 "functions using `#[should_panic]` must return `()`"라며 거절합니다.

## `Err`가 나와야 하는 경우를 확인하기

`Result`를 돌려주는 함수가 올바르게 **거절하는지**는 `should_panic`이 아니라 돌려준 값으로 확인합니다.

| 코드 | 확인하는 것 |
|---|---|
| `assert!(parse_port("http").is_err());` | `Err`이기만 하면 된다. 어떤 `Err`인지는 보지 않는다 |
| `assert_eq!(parse_port("0"), Err(String::from("port 0 is reserved")));` | 정확히 이 `Err`다 |
| `assert_eq!(parse_port("0").unwrap_err(), "port 0 is reserved");` | `Err`를 꺼내 비교한다. `Ok`였다면 여기서 panic한다 |

`unwrap()`과 `unwrap_err()`는 테스트에서 자주 씁니다. 기대와 다른 쪽이 나오면 panic하고, panic은 곧 실패이기 때문입니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `#[should_panic]` | `#[test]` 아래에 한 줄 더 붙이는 attribute |
| `expected = "..."` | panic 메시지에 들어 있어야 하는 글 |
| `-> Result<(), String>` | 성공하면 줄 값이 없고(`()`), 실패하면 `String`을 준다 |
| `Ok(())` | 테스트 끝에 적는 "성공" |
| `.unwrap_err()` | `Err` 안의 값을 꺼낸다. `Ok`면 panic한다 |

## 리뷰어의 체크포인트

- **`#[should_panic]`에 `expected`가 있는가.** 없으면 아무 panic에나 통과한다. 준비 코드의 index 에러나 0으로 나누기 같은 다른 버그가 테스트를 통과시킨다.
- **어디서 panic하는가.** `should_panic` 테스트의 본문이 길면, 확인하려는 호출보다 앞에서 panic해도 통과한다. 본문은 짧을수록 좋다.
- **경계값은 반대쪽도 본다.** "100 초과는 거절"을 확인했다면 "100은 받는다"도 있어야 한다. 그것은 `should_panic`이 **아닌** 평범한 테스트다.
- **`is_err()`만으로 충분한가.** 거절하는 이유가 여럿인 함수라면 엉뚱한 이유로 거절해도 통과한다. 어떤 `Err`인지 비교한다.
- **panic인가 `Result`인가.** 호출하는 쪽이 대처할 수 있는 실패라면 함수가 `Result`를 돌려주는 편이 맞고, 테스트도 `Err`를 비교하는 쪽이 더 정확하다.
