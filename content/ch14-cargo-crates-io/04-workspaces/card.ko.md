## 한 줄 모델

**workspace는 여러 package가 `Cargo.lock` 하나와 `target` 폴더 하나를 함께 쓰는 묶음이다. 묶여 있어도 각각은 여전히 따로인 crate다.**

```text
add/
├── Cargo.toml        ← [workspace]
├── Cargo.lock        ← 하나뿐
├── target/           ← 하나뿐
├── adder/
│   ├── Cargo.toml
│   └── src/main.rs
└── add_one/
    ├── Cargo.toml
    └── src/lib.rs
```

맨 위의 `Cargo.toml`에는 `[package]`가 없고 `[workspace]`가 있습니다.

```toml
[workspace]
resolver = "3"
members = ["adder", "add_one"]
```

## 함께 쓰는 것과 따로인 것

| | workspace에서 |
|---|---|
| `Cargo.lock` | **하나.** 모든 member가 외부 crate의 같은 version을 쓴다 |
| `target` | **하나.** 어느 폴더에서 빌드해도 맨 위의 `target`에 만든다. member끼리 서로를 다시 빌드하지 않아도 된다 |
| `cargo build`, `cargo test` | 맨 위에서 실행하면 **모든 member** |
| dependency 선언 | **member마다 따로.** 자기 `Cargo.toml`에 적은 것만 쓸 수 있다 |
| visibility | **crate마다 따로.** `pub(crate)`는 그 crate 안까지다 |
| publish | **crate마다 따로.** `cargo publish -p add_one` |

## member끼리 쓰려면

같은 workspace에 있다는 것만으로는 서로를 쓸 수 없습니다. 쓰는 쪽의 `Cargo.toml`에 적습니다.

```toml
# adder/Cargo.toml
[dependencies]
add_one = { path = "../add_one" }
```

`path`는 그 `Cargo.toml`이 있는 폴더에서 본 상대 경로입니다.

dependency는 건너뛰어 전해지지 않습니다. `add_one`이 `rand`를 적었어도 `adder`가 `rand`를 쓰려면 `adder/Cargo.toml`에도 적어야 합니다. 두 곳에 적어도 `Cargo.lock`이 하나이므로 같은 version이 쓰입니다.

## member 하나를 고르는 -p

```text
$ cargo run -p adder
$ cargo test -p add_one
```

| 명령 (맨 위에서) | 대상 |
|---|---|
| `cargo test` | 모든 member의 unit test, 그다음 doc test |
| `cargo test -p add_one` | `add_one`의 테스트만 |
| `cargo run -p adder` | `adder`의 binary |

`-p`는 **무엇을** 고를 뿐입니다. 프로그램의 current directory는 명령을 입력한 폴더 그대로입니다. 상대 경로로 여는 파일은 거기에서 찾습니다.

## cargo test는 실패한 crate에서 멈춘다

workspace의 `cargo test`는 crate를 하나씩 테스트하다가 실패가 나온 crate에서 멈춥니다. 그 뒤의 crate와 doc test는 실행되지 않습니다.

```text
error: test failed, to rerun pass `-p add_two --lib`
```

전부 실행하려면 `cargo test --no-fail-fast`를 씁니다.

## 언제 workspace로 나누는가

Book의 설명으로, 프로젝트가 커지면 library crate를 여러 개로 나누고 싶어지고, workspace는 함께 개발하는 관련 package들을 관리하는 데 도움이 됩니다.

| 나누면 얻는 것 | 치르는 것 |
|---|---|
| crate 사이의 의존 방향이 `Cargo.toml`에 적히고 컴파일러가 지킨다 | 경계를 넘는 것은 모두 `pub`이어야 한다 |
| 바꾼 crate와 그것을 쓰는 crate만 다시 빌드한다 | 내부 도우미를 공유하려면 그것도 public API가 된다 |
| 한 crate만 따로 publish할 수 있다 | crate마다 version과 문서를 관리한다 |

## 리뷰어의 체크포인트

- **member의 `[dependencies]`.** 의존 방향이 의도한 대로인가. 바탕이 되는 crate가 그 위에 쌓은 crate를 알고 있지 않은가.
- **"테스트 통과".** 어떤 명령의 결과인가. `-p`를 붙인 결과는 그 crate에 대한 것이다.
- **실패한 CI 로그.** 모든 member의 `Running` 줄이 있는가. 없는 crate는 통과한 것이 아니라 실행되지 않은 것이다.
- **경계를 넘으려고 `pub`으로 바꾼 항목.** 정말 그 crate의 public API인가, 아니면 crate를 잘못 나눈 것인가.
- **상대 경로로 파일을 여는 코드.** 어느 폴더에서 실행한다고 가정하는가.
