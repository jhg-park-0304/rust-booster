## 한 줄 모델

**`///` 안의 예제는 `cargo test`가 컴파일하고 실행한다. 문서가 코드와 어긋나면 테스트가 실패한다.**

```rust
/// Adds one to the number given.
///
/// # Examples
///
/// ```
/// let arg = 5;
/// let answer = my_crate::add_one(arg);
///
/// assert_eq!(6, answer);
/// ```
pub fn add_one(x: i32) -> i32 {
    x + 1
}
```

`///` 주석은 Markdown으로 쓰고, `cargo doc`이 HTML 문서로 만듭니다. `cargo doc --open`은 만든 문서를 브라우저로 엽니다.

## 문서 주석은 두 가지

| 모양 | 붙는 곳 | 쓰는 자리 |
|---|---|---|
| `///` | 바로 **뒤에 오는** 항목 | 함수, struct, enum, field의 위 |
| `//!` | 이 주석을 **담고 있는** 항목 | `src/lib.rs`나 module 파일의 맨 위. crate나 module 전체의 설명 |

`///`는 컴파일러에게 attribute입니다. `/// 설명`은 `#[doc = "설명"]`과 같습니다. 그래서 `#[derive]`처럼 항목의 **위**에 오고, 함수 본문 안의 식 앞에는 올 수 없습니다. 본문 안의 설명에는 `//`를 씁니다.

## 자주 쓰는 section

| section | 적는 것 |
|---|---|
| `# Examples` | 사용 예 |
| `# Panics` | 이 함수가 panic하는 경우 |
| `# Errors` | `Result`를 돌려준다면 어떤 에러가 언제 나오는지 |
| `# Safety` | `unsafe` 함수라면 호출자가 지켜야 할 조건 |

## 예제는 테스트다

`cargo test`는 unit test를 돌린 뒤 `Doc-tests` 단계에서 문서의 코드 블록을 하나씩 실행합니다.

```text
   Doc-tests my_crate

running 1 test
test src/lib.rs - add_one (line 5) ... ok
```

이름은 파일, 문서가 붙은 항목, 코드 블록이 시작하는 줄 번호로 만들어집니다.

doc test는 crate **밖에서** 컴파일됩니다. 예제마다 이 crate를 dependency로 쓰는 작은 프로그램이 됩니다.

| | unit test | doc test |
|---|---|---|
| 서 있는 자리 | crate 안 | crate 밖. 사용자와 같은 자리 |
| 이름을 쓰는 방법 | `use super::*;` | `my_crate::add_one(...)` |
| private 항목 | 쓸 수 있다 | 쓸 수 없다 |
| 컴파일 실패 | 전체가 빌드되지 않는다 | 그 예제 하나가 `FAILED` |

## 코드 블록의 표시

여는 ```` ``` ```` 뒤의 단어가 예제를 어떻게 다룰지 정합니다. Book에는 나오지 않지만 남의 crate를 읽으면 바로 만납니다.

| 표시 | 컴파일 | 실행 | 결과 줄 |
|---|---|---|---|
| (없음) | 한다 | 한다 | `ok` 또는 `FAILED` |
| `should_panic` | 한다 | 한다. panic해야 통과 | `- should panic ... ok` |
| `no_run` | 한다 | **안 한다** | `- compile ... ok` |
| `ignore` | **안 한다** | **안 한다** | `ignored` |
| `text` | Rust 코드가 아니다. 테스트 목록에 없다 | | |

`no_run`과 `ignore`가 붙은 예제의 `assert_eq!`는 실행되지 않습니다. 숫자가 틀려도 실패하지 않습니다.

## doc test가 보지 않는 것

doc test가 확인하는 것은 **코드 블록 안쪽**까지입니다.

- 블록 바깥의 문장. "100을 넘으면 panic한다"는 문장은 함수가 `Err`를 돌려주게 바뀐 뒤에도 그대로 남는다.
- `ignore`, `no_run`, `text`가 붙은 블록의 내용.
- 예제가 없는 함수.

## 리뷰어의 체크포인트

- **public 함수의 반환 타입이나 실패 방식이 바뀐 diff.** 그 위의 `///`도 함께 바뀌었는가. `# Panics`와 `# Errors`가 지금의 동작을 말하는가.
- **`ignore`와 `no_run`.** 왜 붙었는가. 실패하던 예제를 끄려고 붙인 것은 아닌가.
- **"test result: ok".** `ignored`의 숫자와 `- compile` 표시를 읽는다.
- **doc test의 실패.** 코드가 틀렸는가, 문서가 틀렸는가. 어느 쪽을 고칠지 먼저 정한다.
- **private 함수의 문서에 있는 예제.** crate 밖에서는 부를 수 없으므로 컴파일되지 않는다.
