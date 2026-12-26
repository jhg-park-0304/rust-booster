## 한 줄 모델

**`crate::`는 그 줄이 적힌 파일이 속한 crate의 root이고, 다른 crate는 이름으로 부른다. 그 이름은 그 파일이 속한 package의 `Cargo.toml`에 적혀 있다.**

앞의 네 단원에서 배운 것을 crate 하나의 바깥으로 넓힙니다. crate와 package, crate root의 자리는 7.1에서 봤습니다. 여기에 용어 둘을 더합니다.

| 용어 | 뜻 |
|---|---|
| dependency | `Cargo.toml`의 `[dependencies]`에 적은 다른 package |
| workspace | 함께 빌드하는 package 여러 개. 맨 위 `Cargo.toml`의 `[workspace]` |

`src/`라는 디렉터리 이름에는 의미가 없습니다. `mod x;`는 **root 파일이 있는 디렉터리**를 기준으로 파일을 찾습니다.

## 한 package 안의 library와 실행 파일

```text
bat/
├── Cargo.toml            name = "bat"
└── src/
    ├── lib.rs            library crate `bat`의 root
    ├── config.rs         bat::config
    └── bin/bat/
        ├── main.rs       실행 파일 crate의 root
        └── config.rs     (실행 파일의) crate::config
```

- 둘은 **다른 crate**입니다. `mod`로 이어져 있지 않습니다.
- 실행 파일은 library를 package 이름으로 부릅니다. `bat::config::Config`.
- 실행 파일에서 `crate::`는 실행 파일의 root입니다. library의 module을 `crate::config`로 부를 수 없습니다.
- 실행 파일은 library의 `pub`인 것만 쓸 수 있습니다. `pub(crate)`는 library 안까지입니다.
- 같은 파일을 `lib.rs`와 `main.rs` 양쪽에서 `mod config;`로 선언하면 두 번 컴파일됩니다. 두 crate의 `Config`는 이름만 같은 **서로 다른 타입**이라 한쪽 값을 다른 쪽 함수에 넘길 수 없습니다.

## 경로의 첫 조각

| 첫 조각 | 찾는 곳 |
|---|---|
| `crate`, `self`, `super` | 지금 crate 안 |
| 지금 module에 있는 이름 | 지금 crate 안. `mod` 선언이나 `use` 줄 |
| package 자신의 이름 | 같은 package의 library root |
| `std`, `core`, `alloc` | 표준 library |
| 그 밖의 이름 | **그 파일이 속한 package의** `Cargo.toml`에 적힌 dependency |

## Cargo.toml의 dependency 읽기

```toml
[dependencies]
anyhow = "1.0.75"                                             # crates.io에서 받는다
grep-matcher = { version = "0.1.10", path = "../matcher" }    # 이 레포 안에 있다
```

- **이름.** `Cargo.toml`의 `grep-matcher`는 코드에서 `grep_matcher`입니다. `-`가 `_`로 바뀝니다.
- **위치.** `path`는 그 `Cargo.toml`이 있는 디렉터리를 기준으로 합니다. `path`가 없으면 소스는 레포 밖에 있습니다.
- **직접 적은 것만.** dependency의 dependency는 이름으로 부를 수 없습니다. 쓰려면 자기 `Cargo.toml`에 적거나, 중간 crate가 `pub use`나 `pub extern crate`로 다시 내보낸 경로를 씁니다.

## 낯선 레포를 여는 순서

1. 맨 위 `Cargo.toml`을 엽니다. `[workspace]`가 있으면 `members`가 package 목록입니다.
2. package마다 crate root를 찾습니다. 정해진 자리를 보고, `[lib]`, `[[bin]]`, `build`의 `path`를 봅니다.
3. 읽으려는 파일이 어느 root 아래인지 `mod` 선언을 거슬러 올라가 확인합니다.
4. 경로의 첫 조각이 crate 이름이면 그 package의 `Cargo.toml`에서 dependency를 찾습니다.
5. 도착한 root에 정의가 없으면 `pub use`나 `pub extern crate` 줄을 찾습니다.

## 리뷰어의 체크포인트

- **같은 파일에 대한 `mod` 선언이 두 root에 있는가.** 코드가 두 번 컴파일되고 타입이 둘로 갈립니다. library에 두고 실행 파일은 package 이름으로 부릅니다.
- **실행 파일에만 있는 로직.** `tests/`와 다른 crate는 binary crate의 것을 가져다 쓸 수 없습니다. 테스트할 로직은 library에 둡니다.
- **새 dependency.** 어느 package의 `Cargo.toml`에 추가되었는가. workspace의 다른 package에서는 그 이름을 쓸 수 없습니다.
- **코드를 다른 디렉터리로 옮긴 PR.** 같은 crate 안에서 옮긴 것인가, 다른 crate로 옮긴 것인가. 후자라면 `pub(crate)`였던 것이 보이지 않게 됩니다.
- **이름이 같은 파일.** `config.rs`, `error.rs`, `util.rs`는 crate마다 하나씩 있기 쉽습니다. 어느 crate의 것인지 경로의 첫 조각으로 확인합니다.

## Rust Book에서는

이 단원의 내용은 Book의 한 절에 모여 있지 않습니다.

- library와 실행 파일을 한 package에 두는 방법: [7.3의 마지막 절](https://doc.rust-lang.org/book/ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html#best-practices-for-packages-with-a-binary-and-a-library)
- 다른 package의 crate 쓰기: [7.4](https://doc.rust-lang.org/book/ch07-04-bringing-paths-into-scope-with-the-use-keyword.html)의 "Using External Packages"
- workspace: [14.3 Cargo Workspaces](https://doc.rust-lang.org/book/ch14-03-cargo-workspaces.html)
