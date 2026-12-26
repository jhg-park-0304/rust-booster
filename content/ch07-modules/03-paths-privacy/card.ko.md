## 한 줄 모델

**경로는 어디서 출발하는지로 읽고, 쓸 수 있는지는 조각마다 따로 확인한다. `pub`이 없으면 그 module과 그 아래에서만 보인다.**

## 경로의 출발점

| 경로의 시작 | 출발점 |
|---|---|
| `crate::` | crate root. 어느 파일에 적어도 같은 것을 가리킨다 |
| `super::` | 부모 module |
| `self::` | 지금 module |
| (아무것도 없음) | 지금 module. `self::`를 붙인 것과 같다 |

```text
crate
└── shop            src/shop.rs
    ├── cart        src/shop/cart.rs
    └── tax         src/shop/tax.rs
```

`cart.rs`에서 `tax`의 `rate`를 가리키는 경로는 `crate::shop::tax::rate` 또는 `super::tax::rate`입니다. `shop::tax::rate`는 `main.rs`에서는 통하지만 `cart.rs`에서는 통하지 않습니다. `cart` module 안에는 `shop`이라는 이름이 없기 때문입니다.

- `super`는 디렉터리가 아니라 **module tree**에서 한 칸 위입니다. `src/export/json.rs`의 `super`는 `export` module이고, 그 파일은 `src/export/mod.rs`입니다.
- 형제 module은 `super::형제`로 가리킵니다.

## private이 기본이다

`pub`을 붙이지 않은 함수, struct, field, method, module은 모두 private입니다.

**private인 것은 정의된 module과 그 아래의 모든 module에서 보입니다.**

| 어디서 쓰는가 | 되는가 |
|---|---|
| 같은 module | 된다 |
| 자식, 손자 module | 된다 |
| 부모 module | 안 된다 |
| 형제 module | 안 된다 |

자식은 조상의 private을 볼 수 있고, 부모는 자식의 private을 볼 수 없습니다.

## 경로의 조각마다 확인한다

`storage::disk::read`를 쓰려면 `storage`, `disk`, `read` 세 조각이 모두 쓰는 쪽에서 보여야 합니다.

```rust
// src/storage.rs
mod disk;              // private: storage와 그 아래에서만 보인다

// src/storage/disk.rs
pub fn read() -> String { String::from("data") }
```

`read`에 `pub`이 있어도 `main.rs`는 `storage::disk::read()`를 부를 수 없습니다. `disk` 조각에서 막힙니다. **`pub`은 "이 module에 올 수 있는 쪽에게 공개한다"는 뜻입니다.**

## 공개 범위

| 표시 | 보이는 범위 |
|---|---|
| (없음) | 정의된 module과 그 아래 |
| `pub(super)` | 부모 module과 그 아래 |
| `pub(crate)` | 이 crate 전체. 다른 crate에서는 보이지 않는다 |
| `pub` | 이 module에 올 수 있는 모든 곳 |

## struct와 enum

```rust
pub struct Account {
    pub owner: String,   // 바깥에서 읽고 바꿀 수 있다
    balance: u32,        // 이 module만 읽고 바꾼다
}

pub enum Plan { Free, Pro }   // variant는 전부 공개된다
```

- `pub struct`는 타입 이름만 공개합니다. **field는 하나씩 따로** 정합니다.
- private field가 하나라도 있으면 바깥에서는 `Account { ... }`로 직접 만들 수 없습니다. 그 module이 제공하는 함수로만 만들 수 있습니다.
- `pub enum`의 variant는 모두 공개됩니다.
- `impl` 안의 method도 하나씩 `pub`을 붙입니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `super::f()` | 부모 module의 `f` |
| `self::f()` | 지금 module의 `f`. `f()`와 같다 |
| `crate::a::f()` | root에서 출발해 `a`의 `f` |
| `pub fn f()` | 이 module에 올 수 있는 쪽은 `f`를 쓸 수 있다 |
| `pub(crate) fn f()` | 이 crate 안에서만 쓸 수 있다 |
| `pub(super) fn f()` | 부모 module까지만 쓸 수 있다 |
| `pub(crate) mod a;` | module `a`는 이 crate 안에서만 보인다 |

## 리뷰어의 체크포인트

- **`pub`이 추가된 diff.** 컴파일 에러를 없애려고 붙인 것인가, 공개하려고 붙인 것인가. `pub(crate)`나 `pub(super)`로 충분한가.
- **field에 붙은 `pub`.** 바깥에서 그 값을 바꿔도 되는가. 읽기만 필요하면 method로 준다.
- **`pub(crate) mod`가 `pub mod`로 바뀐 줄.** 그 module의 모든 `pub` item이 한꺼번에 공개된다.
- **"private이니 밖에서 못 쓴다"는 주장.** 자식 module이 있으면 거기서는 쓸 수 있다.
- **"`pub`이니 어디서든 쓴다"는 주장.** 위쪽 `mod` 선언 중 하나라도 private이면 거기서 막힌다.
- **옮겨 적은 경로.** `crate::`로 시작하지 않는 경로는 파일이 바뀌면 뜻이 달라진다.
