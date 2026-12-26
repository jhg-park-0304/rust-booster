## 한 줄 모델

**테스트가 어디에 있느냐가 그 테스트가 무엇을 볼 수 있는지를 정한다.**

| | unit test | integration test |
|---|---|---|
| 있는 곳 | `src/` 안. 확인할 코드와 같은 파일의 `mod tests` | package의 `tests/` directory |
| crate | 그 library crate의 일부 | 파일 하나가 별도의 crate 하나 |
| 볼 수 있는 것 | private 항목까지 전부 | `pub`인 것만 |
| 가져오는 방법 | `use super::*;` | `use pricing::total;` |
| 확인하는 것 | 부품 하나가 맞게 동작하는가 | 바깥 사용자가 쓰는 대로 조립했을 때 맞게 동작하는가 |

```text
pricing
├── Cargo.toml
├── src
│   └── lib.rs          unit test는 이 안의 #[cfg(test)] mod tests
└── tests
    ├── checkout.rs     integration test crate
    ├── refunds.rs      integration test crate
    └── common
        └── mod.rs      두 파일이 나눠 쓰는 helper
```

## unit test: `#[cfg(test)]`와 private 함수

```rust
fn apply_coupon(sum: u32, coupon: u32) -> u32 { ... }   // private

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn coupon_larger_than_sum() {
        assert_eq!(apply_coupon(500, 800), 0);
    }
}
```

`#[cfg(test)]`는 "`cargo test`일 때만 이 module을 컴파일하라"는 표시입니다. `cargo build`의 결과물에는 테스트 코드가 들어가지 않습니다.

`mod tests`는 이 파일의 child module입니다. 7장의 규칙대로 child는 parent의 private 항목을 볼 수 있습니다. 그래서 unit test는 `pub`이 아닌 `apply_coupon`을 직접 부를 수 있습니다.

## integration test: 바깥 crate의 눈

`tests/` 안의 파일은 `pricing`을 **dependency로 쓰는 다른 crate**입니다. 이 library를 가져다 쓰는 사람과 같은 자리에 있습니다.

```rust
use pricing::total;          // pub이라서 된다
use pricing::apply_coupon;   // error[E0603]: function `apply_coupon` is private
```

`tests/` 안에는 `#[cfg(test)]`를 붙이지 않습니다. cargo가 이 directory를 `cargo test`일 때만 컴파일합니다.

## `tests/`의 파일 하나가 crate 하나

| 사실 | 결과 |
|---|---|
| 파일마다 따로 컴파일된다 | 출력에 `Running tests/checkout.rs`처럼 파일별 구역이 생긴다 |
| 서로 다른 crate다 | 한 파일의 함수를 다른 파일에서 부를 수 없다 |
| `tests/` 바로 아래의 `.rs` 파일은 모두 테스트 crate다 | `tests/common.rs`를 만들면 `running 0 tests`인 구역이 하나 생긴다 |

나눠 쓰는 helper는 `tests/common/mod.rs`에 둡니다. 하위 directory는 테스트 crate로 취급되지 않습니다. 쓰려는 파일마다 `mod common;`을 적어야 합니다. 파일마다 별도의 crate라서, 한 파일의 `mod common;`은 다른 파일에 아무 효과가 없습니다.

## binary crate만 있는 package

`src/main.rs`만 있고 `src/lib.rs`가 없으면 integration test가 `use`할 crate가 없습니다. binary crate는 다른 crate가 가져다 쓸 수 없기 때문입니다.

```text
error[E0432]: unresolved import `greeter`
```

그래서 로직은 `src/lib.rs`에 두고, `src/main.rs`는 그것을 부르기만 하는 짧은 코드로 둡니다. 12장의 프로젝트가 이 구조입니다.

## cargo가 실행하는 순서

`cargo test`는 대상을 하나씩 차례로 실행합니다. unit test, 그다음 `tests/`의 각 파일, 마지막으로 doc test입니다.

| 명령 | 실행되는 것 |
|---|---|
| `cargo test` | 차례대로 전부. **한 대상에서 실패가 나오면 그 뒤의 대상은 실행하지 않는다** |
| `cargo test --no-fail-fast` | 실패가 나와도 끝까지 전부 |
| `cargo test --lib` | unit test만 |
| `cargo test --test checkout` | `tests/checkout.rs`만 |

unit test 하나가 실패하면 출력은 거기서 끝납니다. integration test는 통과도 실패도 아닙니다. 실행되지 않았습니다.

## 리뷰어의 체크포인트

- **테스트 때문에 `pub`이 된 항목이 있는가.** `tests/`에서 부르려고 내부 함수를 `pub`으로 바꾸면 공개 API가 늘어난다. 내부 동작의 확인은 unit test가 할 일이다.
- **integration test가 `pub` API만으로 사용자의 흐름을 따라가는가.** 내부 함수를 하나씩 부르고 있다면 unit test와 같은 일을 두 번 하는 것이다.
- **`main.rs`에 로직이 있는가.** 있으면 그 로직은 integration test가 닿지 못한다.
- **실패 출력이 어디에서 끝났는가.** `Running tests/...` 구역이 안 보이면 그 테스트들은 실행되지 않은 것이다.
- **`--test <이름>`이나 `--lib`로 돌린 결과인가.** 그 대상 밖의 테스트에 대해서는 아무것도 말해 주지 않는다.
