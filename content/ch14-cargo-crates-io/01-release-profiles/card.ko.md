## 한 줄 모델

**profile은 컴파일러에게 넘기는 설정 묶음의 이름이다. 소스가 같아도 profile이 다르면 다른 프로그램이 나온다.**

cargo에는 기본 profile이 둘 있습니다.

| 명령 | profile | 결과물 | 목적 |
|---|---|---|---|
| `cargo build`, `cargo run`, `cargo test` | `dev` | `target/debug/` | 개발. 자주 빌드한다 |
| `cargo build --release`, `cargo run --release` | `release` | `target/release/` | 배포. 한 번 빌드해서 여러 번 실행한다 |

빌드가 끝나면 cargo가 어느 profile이었는지 알려 줍니다.

```text
$ cargo build
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.00s
$ cargo build --release
    Finished `release` profile [optimized] target(s) in 0.32s
```

## profile 안에 들어 있는 것

profile은 서로 독립인 설정 여러 개입니다. 이 단원에서 읽는 것은 셋입니다.

| 설정 | 정하는 것 | dev | release |
|---|---|---|---|
| `opt-level` | 최적화 수준. 0부터 3 | 0 | 3 |
| `debug-assertions` | `debug_assert!`가 검사하는지 | true | false |
| `overflow-checks` | 정수 overflow에서 panic하는지 | true | false |

`opt-level`이 높을수록 컴파일은 오래 걸리고 실행은 빨라집니다. 개발 중에는 빨리 빌드되는 것이 중요하고, 배포할 때는 빨리 실행되는 것이 중요합니다. 기본값은 그 차이에서 나왔습니다.

## Cargo.toml에서 바꾸기

`[profile.*]` section에 적은 설정만 기본값을 덮어씁니다. 적지 않은 것은 그대로입니다.

```toml
[profile.dev]
opt-level = 1

[profile.release]
overflow-checks = true
```

위 설정은 dev의 최적화를 한 단계 올리고, release에서도 overflow를 검사합니다. 하나를 바꿔도 다른 설정은 따라오지 않습니다. `opt-level`을 3으로 올린 dev에서도 overflow 검사는 켜져 있습니다.

## 속도 말고 달라지는 것

release가 빠르다는 것은 누구나 압니다. 리뷰에서 놓치는 것은 **동작이 달라지는 코드**입니다.

```rust
let total: u8 = a + b;                    // 255를 넘으면?
debug_assert!(percent <= 100);            // 100을 넘으면?
```

| 코드 | dev | release |
|---|---|---|
| 넘치는 `a + b` | panic | 돌아간 값(wrapping)으로 계속 실행 |
| 거짓인 `debug_assert!` | panic | 아무 일도 없다 |
| 거짓인 `assert!` | panic | panic |

둘 다 **dev에서는 멈추고 release에서는 틀린 값으로 계속 갑니다.** 개발하는 사람은 dev로 실행하고 사용자는 release binary를 받으므로, 문제가 개발자에게는 보이고 사용자에게서는 조용히 일어납니다.

## profile에 기대지 않는 덧셈

넘칠 수 있는 계산에는 어느 profile에서나 같은 답을 내는 method를 씁니다.

| method | 넘칠 때 | 쓰는 곳 |
|---|---|---|
| `checked_add` | `None` | 넘치면 에러로 다뤄야 할 때. 금액, 수량 |
| `wrapping_add` | 돌아간 값 | 돌아가는 것이 의도일 때. hash, checksum |
| `saturating_add` | 최댓값 | 끝에서 멈추는 것이 의도일 때. 음량, 진행률 |

`sub`, `mul`에도 같은 이름의 method가 있습니다.

## 리뷰어의 체크포인트

- **"`cargo run`으로 확인했다."** 그것은 dev 빌드다. 배포되는 것은 release 빌드다.
- **바깥에서 온 값을 `debug_assert!`로 검사하는 코드.** release에서는 그 줄이 없다. 입력 검증은 `if`와 `Result`로 한다.
- **금액, 수량, 길이를 `+`와 `*`로 계산하는 코드.** 넘칠 수 있는가. 넘치면 무엇을 해야 하는가.
- **`Cargo.toml`의 `[profile.*]` 변경.** 소스가 한 줄도 바뀌지 않아도 동작이 바뀐다. diff에서 건너뛰지 않는다.
- **CI가 `cargo test`만 돌리는 경우.** release에서만 나타나는 동작은 테스트되지 않는다.
