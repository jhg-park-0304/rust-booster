## 한 줄 모델

**`cargo install`은 남이 만든 프로그램을 release profile로 빌드해서 내 `$PATH`에 놓는다. 그렇게 놓인 `cargo-<이름>`은 `cargo <이름>`으로 실행된다.**

## 14.4: cargo install

```text
$ cargo install ripgrep
```

crates.io에서 소스를 받아 내 컴퓨터에서 컴파일하고, 만들어진 실행 파일을 설치 폴더의 `bin`에 넣습니다. rustup으로 Rust를 설치했다면 그 폴더는 `$HOME/.cargo/bin`입니다. 이 폴더가 `$PATH`에 들어 있어야 설치한 프로그램을 이름으로 실행할 수 있습니다.

| 사실 | 뜻 |
|---|---|
| **binary target이 있는 crate만** 설치된다 | library만 있는 crate는 혼자 실행할 수 없으므로 설치할 것이 없다 |
| **release profile**로 빌드한다 | 설치된 프로그램에는 `debug_assert!`와 overflow 검사가 없다 (14.1) |
| 내 컴퓨터에서 컴파일한다 | Rust toolchain이 필요하고 시간이 걸린다 |

binary target은 `src/main.rs`가 있거나 다른 파일을 binary로 지정한 crate에 생기는 실행 프로그램입니다. Book의 말로, library target은 혼자 실행할 수 없고 다른 프로그램에 넣어 쓰기에 알맞습니다.

## install과 dependency는 다른 일이다

| | `cargo install ripgrep` | `[dependencies]`에 `rand` 추가 |
|---|---|---|
| 받는 것 | 실행 프로그램 | 내 코드가 부를 library |
| 놓이는 곳 | `$HOME/.cargo/bin` | 내 프로젝트의 빌드 안 |
| 영향 범위 | 내 컴퓨터 전체 | 이 프로젝트 하나 |
| `Cargo.toml`이 바뀌는가 | 아니다 | 바뀐다 |

Book은 `cargo install`을 system package를 대신하는 것이 아니라, Rust 개발자들이 crates.io에 공유한 도구를 편하게 설치하는 방법이라고 설명합니다.

## 14.5: cargo-이름

`$PATH`에 `cargo-something`이라는 실행 파일이 있으면 `cargo something`으로 실행할 수 있습니다. cargo를 고칠 필요가 없습니다. 이렇게 추가된 명령은 `cargo --list`에 나옵니다.

cargo는 그 프로그램을 시작할 때 **subcommand 이름을 첫 인자로 넘깁니다.**

| 입력 | 프로그램이 받는 인자 |
|---|---|
| `cargo hello Kim` | `cargo-hello`, `hello`, `Kim` |
| `cargo-hello Kim` | `cargo-hello`, `Kim` |

## 이 장을 잇는 선

| 단계 | 일어나는 일 | 놓치기 쉬운 것 |
|---|---|---|
| 개발 | `cargo run`. dev profile | 여기서 본 panic은 dev의 것이다 |
| publish | `cargo publish` | 되돌릴 수 없다 |
| 설치 | `cargo install`. release profile | 사용자가 받는 것은 다른 빌드다 |
| 실행 | `$PATH`의 binary | 어떻게 불렸는가에 따라 인자가 다르다 |

## 리뷰어의 체크포인트

- **`cargo install`로 배포하는 도구.** release 빌드로 확인했는가. `debug_assert!`와 넘치는 계산에 기대고 있지 않은가.
- **cargo subcommand로 쓰일 프로그램.** `cargo <이름>`으로 불릴 때와 직접 불릴 때를 모두 실행해 보았는가.
- **설치하라고 적힌 crate 이름.** `cargo install`은 남의 코드를 받아 내 계정의 권한으로 컴파일하고 실행하게 만든다. 이름의 철자와 출처를 확인한다.
- **"설치했는데 실행이 안 된다."** `$HOME/.cargo/bin`이 `$PATH`에 있는가.
