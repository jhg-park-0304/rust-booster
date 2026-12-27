## 한 줄 모델

**`pub`으로 내놓은 것은 약속이고, publish는 그 약속을 되돌릴 수 없게 만든다. `pub use`는 안쪽 구조를 바꾸지 않고 약속의 모양을 정하는 도구다.**

## pub use로 얼굴 정하기

작성자에게 편한 구조와 사용자에게 편한 구조는 다릅니다.

```rust
// 안쪽 구조
pub mod kinds {
    pub enum PrimaryColor { Red, Yellow, Blue }
}
pub mod utils {
    pub fn mix(/* ... */) { /* ... */ }
}
```

```rust
// 사용자가 써야 하는 것
use art::kinds::PrimaryColor;
use art::utils::mix;
```

root에 `pub use`를 두면 정의를 옮기지 않고 짧은 경로가 생깁니다.

```rust
pub use self::kinds::PrimaryColor;
pub use self::utils::mix;
```

```rust
// 이제 이렇게도 쓸 수 있다
use art::PrimaryColor;
use art::mix;
```

| 사실 | 뜻 |
|---|---|
| `pub use`는 이름을 하나 더 붙인다 | 두 경로는 같은 타입이다. 섞어 쓸 수 있다 |
| `pub use`는 visibility를 넓히지 못한다 | `pub(crate)` 항목을 밖으로 내보내면 `E0364` |
| module이 private이면 그 경로는 막힌다 | `mod kinds` + `pub use`라면 `art::PrimaryColor`만 남는다 |
| 문서 첫 화면에 Re-exports 목록이 생긴다 | 사용자가 module을 뒤지지 않아도 된다 |

## publish 전에 채우는 것

```toml
[package]
name = "guessing_game"
version = "0.1.0"
edition = "2024"
description = "A fun game where you guess what number the computer has chosen."
license = "MIT OR Apache-2.0"
```

| 항목 | 규칙 |
|---|---|
| `name` | crates.io 전체에서 하나뿐이어야 한다. 먼저 등록한 사람의 것이다 |
| `description` | 필수. 검색 결과에 나온다 |
| `license` | 필수. SPDX 식별자. 여러 개는 `OR`로 잇는다 |

`cargo login`으로 받은 API token은 `~/.cargo/credentials.toml`에 저장됩니다. 이 token은 비밀입니다.

## publish는 되돌릴 수 없다

Book의 문장 그대로입니다. publish는 영구적입니다. 그 version은 덮어쓸 수 없고, 코드는 특정한 경우가 아니면 지울 수 없습니다. crates.io에 의존하는 모든 프로젝트가 계속 빌드되도록 코드를 영구히 보관하는 것이 crates.io의 목표이기 때문입니다.

| 하고 싶은 일 | 할 수 있는가 |
|---|---|
| 같은 version으로 고쳐서 다시 올린다 | 없다 |
| 새 version을 올린다 | 있다. `version`을 바꾸고 `cargo publish` |
| 올린 version을 지운다 | 없다고 생각한다 |
| 새 프로젝트가 그 version을 고르지 못하게 한다 | 있다. `cargo yank --vers 1.0.1` |

## yank가 하는 일과 하지 않는 일

| | yank한 version |
|---|---|
| 새로 만드는 `Cargo.lock` | 이 version을 고르지 않는다 |
| 이미 이 version이 적힌 `Cargo.lock` | 그대로 내려받고 빌드된다 |
| 코드 | **지워지지 않는다** |
| 되돌리기 | `cargo yank --vers 1.0.1 --undo` |

실수로 비밀(API key, 비밀번호)을 올렸다면 yank로는 해결되지 않습니다. Book의 말대로 그 비밀을 **즉시 새로 발급**해야 합니다.

## version 번호가 전하는 것

Semantic Versioning은 번호를 `MAJOR.MINOR.PATCH`로 읽습니다.

| 바꾼 것 | 1.x.y에서 | 0.x.y에서 |
|---|---|---|
| 버그만 고쳤다 | PATCH | PATCH |
| 기존 코드를 깨지 않고 더했다 | MINOR | PATCH |
| 기존 코드를 깰 수 있다 | MAJOR | MINOR |

cargo는 이 규칙을 믿습니다. `art = "0.1.0"`이라고 적은 사용자에게 0.1.1을 내줄 수 있고 0.2.0은 내주지 않습니다. 깨는 변경을 호환되는 번호로 내면 사용자의 빌드가 예고 없이 깨집니다.

**깨는 변경의 예.** 컴파일러가 사용자 쪽에서 알려 줍니다.

| 변경 | 사용자의 에러 |
|---|---|
| `pub` 항목을 지우거나 이름을 바꾼다. `pub mod`를 private으로 만든다 | `E0432`, `E0603` |
| field가 모두 `pub`인 struct에 `pub` field를 더한다 | `E0063` |
| public enum에 variant를 더한다 | `E0004` |
| public 함수의 parameter나 반환 타입을 바꾼다 | `E0061`, `E0308` |

**깨지 않는 변경의 예.** `pub use`를 더한다. 새 함수나 새 module을 더한다. private인 것을 바꾼다.

## 리뷰어의 체크포인트

- **`pub`이 붙은 모든 것.** 정말 밖에 약속할 것인가. 내부 도우미라면 `pub(crate)`나 private이 맞다.
- **사용자의 첫 `use` 줄.** 가장 자주 쓰는 타입과 함수가 root에서 바로 나오는가.
- **public 항목을 바꾸는 diff.** 지금 쓰는 사람의 코드가 깨지는가. 깨진다면 version이 그것을 말하는가.
- **publish할 파일.** 비밀이 들어 있지 않은가. 올라간 뒤에는 지울 수 없다.
- **`description`과 `license`.** 비어 있으면 publish가 거절된다.
