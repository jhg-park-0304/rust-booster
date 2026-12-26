## 한 줄 모델

**crate는 root 파일 하나에서 시작해 rustc가 한 번에 컴파일하는 단위이고, package는 `Cargo.toml` 하나가 묶는 crate들이다.**

## 용어

| 용어 | 뜻 |
|---|---|
| crate | rustc가 한 번에 컴파일하는 단위 |
| crate root | rustc가 읽기 시작하는 파일. crate마다 하나다 |
| binary crate | 실행 파일이 되는 crate. root에 `fn main`이 있어야 한다 |
| library crate | 다른 crate가 가져다 쓰는 crate. `main`이 없다 |
| package | `Cargo.toml` 하나와 그것이 묶는 crate들. library는 하나까지, binary는 여러 개 |

rustc는 디렉터리를 컴파일하지 않습니다. root 파일 하나를 받아 거기서부터 읽어 나갑니다. 어떤 파일이 root인지는 Cargo가 정합니다.

## crate root가 되는 자리

Cargo는 아래 자리의 파일을 crate root로 봅니다. `Cargo.toml`에 적지 않아도 됩니다.

| 자리 | crate |
|---|---|
| `src/main.rs` | package 이름과 같은 실행 파일 |
| `src/lib.rs` | library. 이름은 package 이름 |
| `src/bin/이름.rs`, `src/bin/이름/main.rs` | 실행 파일 `이름` |
| `examples/이름.rs` | 예제. 파일 하나가 crate 하나다 |
| `tests/이름.rs` | 통합 테스트 |
| `build.rs` | build script. package를 컴파일하기 전에 실행된다 |

`Cargo.toml`에 적으면 다른 자리를 쓸 수 있습니다.

```toml
build = "build/main.rs"

[[bin]]
name = "rg"
path = "crates/core/main.rs"
```

## 한 package에 crate가 여럿

```text
bat/
├── Cargo.toml              name = "bat", build = "build/main.rs"
├── build/main.rs           build script의 root
├── examples/simple.rs      예제 crate의 root
└── src/
    ├── lib.rs              library crate `bat`의 root
    └── bin/bat/main.rs     실행 파일 `bat`의 root
```

- crate는 각각 따로 컴파일됩니다.
- 실행 파일, 예제, build script에는 저마다 `fn main`이 있습니다. library에는 없습니다. 한 레포에 `main`이 여러 개 있는 것은 이상한 일이 아닙니다.
- library crate의 이름은 package 이름입니다. 다른 crate는 그 이름으로 library를 부릅니다. `bat::PrettyPrinter`.
- root가 아닌 파일은 root에서 이어져야 crate의 일부가 됩니다. 어떻게 이어지는지는 7.2에서 다룹니다.

## 낯선 레포에서 시작점 찾기

1. 맨 위 `Cargo.toml`을 엽니다. `[package]`의 `name`이 package 이름입니다.
2. `build`, `[lib]`, `[[bin]]`에 파일 경로가 적혀 있으면 그 파일이 root입니다.
3. 적혀 있지 않은 crate는 정해진 자리에서 찾습니다.
4. 실행 파일의 root에서 `fn main`을 찾습니다. 프로그램은 거기서 시작합니다.

`Cargo.toml`에 `[workspace]`가 있으면 package가 여러 개인 레포입니다. "crate 사이를 따라가기" 단원에서 다룹니다.

## 리뷰어의 체크포인트

- **이 파일은 어느 crate의 것인가.** 같은 레포에 있어도 crate가 다르면 따로 컴파일됩니다. 한쪽을 고쳤다고 다른 쪽이 바뀌지 않습니다.
- **`build.rs`를 고친 PR.** build script는 package를 컴파일하기 전에 빌드하는 사람의 컴퓨터에서 실행됩니다. 파일을 읽고 쓰고 명령을 실행할 수 있으므로 다른 코드보다 주의해서 읽습니다.
- **`[[bin]]`이나 `path`가 바뀐 PR.** 프로그램의 시작점이 다른 파일로 옮겨진 것입니다.
