## 한 줄 모델

**`ok`는 "실행한 테스트 중에 실패가 없다"는 뜻이다.** 몇 개를 실행했는지는 `ok` 옆의 숫자가 말해 줍니다. 둘을 함께 읽어야 합니다.

```text
test result: ok. 2 passed; 0 failed; 1 ignored; 0 measured; 3 filtered out
```

| 숫자 | 뜻 |
|---|---|
| `passed` | 실행했고 통과했다 |
| `failed` | 실행했고 실패했다 |
| `ignored` | `#[ignore]`가 붙어 있어 실행하지 않았다 |
| `filtered out` | 명령에 적은 조건에 맞지 않아 실행하지 않았다 |

위 줄은 테스트 여섯 개 중 둘만 확인했다는 뜻입니다. 나머지 넷이 통과하는지는 이 실행이 말해 주지 않습니다.

## 명령의 두 부분

`cargo test` 뒤의 인자는 `--`를 기준으로 둘로 나뉩니다.

```text
cargo test <cargo에게 주는 것> -- <테스트 실행 파일에게 주는 것>
```

| 명령 | 실행되는 테스트 |
|---|---|
| `cargo test` | `#[ignore]`가 없는 전부 |
| `cargo test add` | 이름에 `add`가 들어 있는 것 |
| `cargo test -- --ignored` | `#[ignore]`가 붙은 것**만** |
| `cargo test -- --include-ignored` | 전부. `#[ignore]`가 붙은 것까지 |
| `cargo test -- --show-output` | 실행되는 테스트는 그대로. 통과한 테스트의 출력도 보여 준다 |
| `cargo test -- --test-threads=1` | 실행되는 테스트는 그대로. 한 번에 하나씩 실행한다 |

## 이름으로 고르기

`cargo test add`는 테스트의 **전체 이름**에 `add`가 들어 있는지를 봅니다. 전체 이름에는 module 경로가 포함됩니다.

| 테스트의 전체 이름 | `cargo test add` | `cargo test parse` |
|---|---|---|
| `tests::add_small` | 실행 | 건너뜀 |
| `tests::sub_after_add` | 실행. 이름 중간에 `add`가 있다 | 건너뜀 |
| `parse_tests::plain` | 건너뜀 | 실행. **module 이름**에 `parse`가 있다 |
| `tests::Add_big` | 건너뜀. 대소문자를 구별한다 | 건너뜀 |

맞는 테스트가 하나도 없어도 에러가 아닙니다. `running 0 tests`와 `test result: ok`가 나오고, 명령은 성공으로 끝납니다.

## `#[ignore]`

```rust
#[test]
#[ignore]
fn below_three_thousand() { ... }
```

`#[ignore]`가 붙은 테스트는 컴파일은 되지만 평소에는 실행되지 않습니다. 결과 줄에 `ignored`라고 나옵니다. 오래 걸리는 테스트를 평소 실행에서 빼 두는 용도입니다. `#[ignore = "이유"]`로 이유를 적어 둘 수 있습니다.

실행되지 않는 테스트는 실패할 수도 없습니다. 꺼 둔 테스트가 지금 통과하는지는 `--ignored`로 돌려 봐야 압니다.

## 출력은 실패한 테스트의 것만 나온다

테스트 안의 `println!`은 가로채집니다. 통과한 테스트의 출력은 버려지고, 실패한 테스트의 출력만 실패 보고에 함께 나옵니다.

```text
---- tests::below_twenty stdout ----
checking below 20

thread 'tests::below_twenty' panicked at src/lib.rs:30:9:
```

통과한 테스트의 출력까지 보려면 `cargo test -- --show-output`을 씁니다.

## 테스트는 동시에 실행된다

`cargo test`는 테스트 여러 개를 여러 thread에서 동시에 실행합니다. 순서는 정해져 있지 않습니다. 그래서 테스트는 서로에게 기대면 안 됩니다.

| 테스트끼리 나눠 쓰는 것 | 생기는 일 |
|---|---|
| 같은 이름의 파일 | 한 테스트가 쓰는 중에 다른 테스트가 읽거나 지운다 |
| 환경 변수, 현재 directory | 한 테스트가 바꾸면 다른 테스트가 바뀐 값을 본다 |
| 다른 테스트가 먼저 만들어 둔 상태 | 그 테스트가 먼저 실행된 날에만 통과한다 |

`--test-threads=1`은 테스트를 하나씩 실행해서 이런 실패를 가려 줍니다. 원인을 없애는 것은 아닙니다. 테스트마다 자기 파일과 자기 값을 쓰게 하는 것이 고치는 방법입니다.

## 리뷰어의 체크포인트

- **`ok` 옆의 숫자를 읽는다.** `0 passed`나 큰 `filtered out`은 확인한 것이 거의 없다는 뜻이다.
- **CI의 명령에 필터가 있는가.** `cargo test add`만 돌리는 CI는 나머지 테스트를 확인하지 않는다. 글자 하나가 틀리면 0개를 돌리고 성공한다.
- **`#[ignore]`가 왜 붙었는가.** 느려서 뺀 것과 실패해서 끈 것은 다르다. 실패해서 끈 테스트는 고쳐야 할 버그의 기록이다.
- **`--test-threads=1`이 필요한 테스트인가.** 그렇다면 테스트끼리 무언가를 나눠 쓰고 있다. 무엇인지 찾는다.
- **테스트의 `println!`.** 통과하면 보이지 않는다. 출력을 눈으로 확인하는 것은 테스트가 아니다.
