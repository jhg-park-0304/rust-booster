## 한 줄 모델

**테스트는 panic하지 않고 끝나면 통과하는 함수다.** "맞는 값을 돌려줬는가"를 Rust가 따로 판단하지 않습니다. 틀렸을 때 panic하게 만드는 것은 테스트를 쓴 사람의 일이고, `assert!` 계열 macro가 그 일을 합니다.

```rust
pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two_numbers() {
        assert_eq!(add(2, 3), 5);
    }
}
```

| 코드 | 하는 일 |
|---|---|
| `#[test]` | 바로 아래 함수가 테스트라고 표시한다. `cargo test`는 이 표시가 붙은 함수만 실행한다 |
| `#[cfg(test)]` | 바로 아래 항목을 `cargo test`로 빌드할 때만 컴파일한다. `cargo build`에는 들어가지 않는다 |
| `mod tests` | 테스트를 모아 두는 평범한 module이다. 이름은 관례다 |
| `use super::*;` | 바깥 module의 이름을 모두 가져온다. 이 줄이 없으면 `add`가 보이지 않는다 |

`cargo test`는 테스트마다 한 줄씩 결과를 적습니다. `tests::adds_two_numbers`는 module 경로를 붙인 테스트의 이름입니다.

```text
running 1 test
test tests::adds_two_numbers ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
```

## 확인하는 macro 셋

| macro | panic하는 때 | 실패했을 때 보여 주는 것 |
|---|---|---|
| `assert!(cond)` | `cond`가 `false`일 때 | 조건식의 글자 그대로 |
| `assert_eq!(a, b)` | `a != b`일 때 | 두 값을 `left`와 `right`로 |
| `assert_ne!(a, b)` | `a == b`일 때 | 두 값을 `left`와 `right`로 |

`assert_eq!`와 `assert_ne!`는 두 값을 비교하고 출력해야 하므로, 그 타입에 `PartialEq`와 `Debug`가 있어야 합니다. 직접 만든 struct라면 `#[derive(PartialEq, Debug)]`를 붙입니다.

세 macro 모두 뒤에 메시지를 덧붙일 수 있습니다. `format!`과 같은 방식으로 씁니다.

```rust
assert!(diff < 1e-9, "off by {diff}");
```

## 실패 출력을 읽는 법

```text
---- tests::partial_page stdout ----

thread 'tests::partial_page' panicked at src/lib.rs:16:9:
assertion `left == right` failed
  left: 2
 right: 3
```

| 줄 | 읽는 법 |
|---|---|
| `tests::partial_page` | 실패한 테스트의 이름 |
| `src/lib.rs:16:9` | panic한 곳. 대개 `assert` 줄이지만, 테스트가 부른 함수 안일 수도 있다 |
| `left` | `assert_eq!`의 **첫째** 인자의 값 |
| `right` | **둘째** 인자의 값 |

Rust에는 "기대한 값을 앞에 쓴다"는 규칙이 없습니다. 그래서 이름이 expected와 actual이 아니라 `left`와 `right`입니다. 어느 쪽이 코드가 낸 값인지는 `assert_eq!` 줄을 보고 정합니다.

## 통과가 말해 주는 것

| 테스트 본문 | 결과 |
|---|---|
| `assert`가 모두 참이다 | 통과 |
| `assert`가 하나도 없고, 함수를 부르기만 한다 | **통과**. 무엇을 돌려줬는지는 아무도 보지 않았다 |
| `assert`는 없지만 부른 함수가 panic한다 | 실패 |
| `assert`가 여럿이고 첫째가 틀렸다 | 실패. 그 뒤의 `assert`는 실행되지 않는다 |

통과는 "적어 둔 경우에서 panic이 없었다"는 뜻입니다. 적지 않은 경우에 대해서는 아무 말도 하지 않습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `#[test]` | attribute. `#[derive(...)]`처럼 바로 아래 항목에 붙는다 |
| `assert!(!valid_name("ab"))` | `valid_name("ab")`가 `false`여야 통과한다 |
| `assert_eq!(a, b, "메시지 {}", x)` | 셋째 인자부터는 실패했을 때 함께 출력할 메시지다 |
| `50_000` | `50000`과 같다. `_`는 읽기 쉬우라고 넣는 구분자다 |

## 리뷰어의 체크포인트

- **`assert`가 있는가.** 함수를 부르고 출력만 하는 테스트는 항상 통과한다. 통과한 테스트의 수는 확인한 것의 수가 아니다.
- **경계값이 있는가.** "5만 원 이상"을 확인하려면 49,999와 50,000이 모두 있어야 한다. `>`와 `>=`의 차이는 그 한 값에서만 드러난다.
- **실패했을 때 어느 쪽이 틀렸는가.** 실패는 코드와 테스트가 서로 다르다는 것만 알려 준다. 요구사항과 대조해서 어느 쪽을 고칠지 정한다.
- **`f64`를 `==`로 비교하는가.** `0.1 + 0.2`는 `0.3`이 아니다. 차이가 충분히 작은지를 본다.
- **`assert!(a == b)`인가 `assert_eq!(a, b)`인가.** 결과는 같지만 실패했을 때 `assert!`는 두 값을 보여 주지 않는다.
