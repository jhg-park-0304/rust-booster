## 한 줄 모델

**`use`는 그것이 적힌 module에 이름을 하나 만든다. 앞에 `pub`을 붙이면 그 이름이 바깥에도 보인다.**

## use가 하는 일

```rust
use crate::format::money;   // 이 module에 `money`라는 이름이 생긴다
```

- 파일을 읽지 않습니다. 이미 module tree에 있는 것에 이름을 붙일 뿐입니다.
- **적힌 module 안에서만** 통합니다. 부모에도, 자식에도, 다른 파일에도 통하지 않습니다.
- `use`의 경로도 보통 경로와 같은 규칙으로 읽습니다. `crate::`, `super::`, `self::`가 없으면 지금 module에서 출발합니다.
- private인 것을 쓸 수 있게 해 주지 않습니다. 볼 수 없는 것은 `use`로도 가져올 수 없습니다.

## 모양 읽기

| 코드 | 이 module에 생기는 이름 |
|---|---|
| `use a::b::f;` | `f` |
| `use a::b;` | `b`. `b::f()`로 쓴다 |
| `use a::b::{f, g};` | `f`, `g` |
| `use a::b::{self, f};` | `b`, `f` |
| `use a::b::f as g;` | `g`. `f`는 생기지 않는다 |
| `use a::b::*;` | `b`의 공개된 이름 전부 (glob) |
| `use a::{b::f, c::{g, h}};` | `f`, `g`, `h` |

중괄호는 앞의 경로를 공통으로 쓴다는 뜻입니다. 여러 줄에 걸쳐 있으면 중괄호가 열린 줄까지 올라가서 경로를 이어 붙입니다.

## 본문의 이름에서 정의까지

1. 본문의 이름을 봅니다. 경로가 붙어 있으면(`a::f`) 첫 조각을 봅니다.
2. 같은 파일에서 그 이름을 정의하는 줄이나 `use` 줄을 찾습니다.
3. `use` 줄의 경로를 `mod` 선언을 따라 읽습니다.
4. 도착한 파일에 정의가 없고 `pub use`가 있으면 그 경로를 한 번 더 따라갑니다.

2에서 찾지 못하면 셋 중 하나입니다.

- `use something::*;`가 가져왔다.
- 언어가 기본으로 넣어 주는 이름이다. `Option`, `Some`, `Result`, `String`, `Vec`, `println!` 등.
- 경로의 첫 조각이 다른 crate의 이름이다. `std`, 그리고 `Cargo.toml`의 `[dependencies]`에 적힌 이름들. "crate 사이를 따라가기" 단원에서 다룹니다.

## 같은 이름

한 module에 같은 이름을 둘 만들 수 없습니다. 둘 다 필요하면 `as`로 이름을 바꾸거나 부모 module을 가져와 `circle::area`, `square::area`로 구분합니다.

관례는 이렇습니다.

| 가져오는 것 | 관례 | 예 |
|---|---|---|
| 함수 | 부모 module까지 | `use std::fs;` 다음에 `fs::read_to_string(...)` |
| struct, enum | 이름까지 | `use std::collections::HashMap;` |

## pub use: re-export

```rust
// src/lib.rs
mod pretty_printer;                    // private module
pub use pretty_printer::PrettyPrinter; // 이름만 root에서 공개
```

바깥에서는 `bat::PrettyPrinter`라고 씁니다. `bat::pretty_printer::PrettyPrinter`는 쓸 수 없습니다.

- **사용자가 쓰는 경로와 파일 구조가 분리됩니다.** 파일을 옮겨도 `pub use` 줄만 고치면 사용자 코드는 그대로입니다.
- 읽는 쪽에서는 한 번 더 따라가야 합니다. root 파일에 정의가 없으면 `pub use` 줄을 찾습니다.
- `pub use`도 권한을 만들어 내지는 못합니다. private 함수를 `pub use`로 내보낼 수는 없습니다.

## 리뷰어의 체크포인트

- **`use ...::*;`가 추가되었는가.** 본문의 이름이 어디서 왔는지 글자로 찾을 수 없게 됩니다. 테스트 module의 `use super::*;` 같은 곳이 아니면 이름을 적게 합니다.
- **`as`로 바꾼 이름.** 본문의 이름과 정의의 이름이 다릅니다. 바꾼 이유가 충돌인지, 그냥 취향인지 봅니다.
- **`Result`, `Error`처럼 흔한 이름.** 표준 library의 것인지, 그 crate가 정의한 별칭인지 `use` 줄에서 확인합니다.
- **library의 root에 추가된 `pub use`.** public API가 늘어난 것입니다. 의도한 것인지 봅니다.
- **`pub mod`와 `pub use`가 같은 것을 둘 다 내보내는가.** 같은 타입에 경로가 둘 생깁니다.
- **다른 파일에서 옮겨 온 `use` 줄.** `crate::`로 시작하지 않으면 뜻이 달라집니다.
