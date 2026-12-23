## 한 줄 모델

**struct는 요청한 것만 할 수 있다.** 출력, 복제, 복사, 비교는 `derive`로 켠 것만 됩니다. 넘길 때는 다른 값과 똑같이 move, `&`, `&mut` 중 하나입니다.

## 함수에 넘기는 세 가지 방법

| 시그니처 | 호출 | 함수가 하는 일 | 호출한 쪽 |
|---|---|---|---|
| `fn f(r: &Rectangle)` | `f(&rect)` | field를 읽는다 | 계속 쓸 수 있다 |
| `fn f(r: &mut Rectangle)` | `f(&mut rect)` | field를 바꾼다 | 계속 쓸 수 있다. 값이 바뀌었을 수 있다 |
| `fn f(r: Rectangle)` | `f(rect)` | 가져간다 | 더 쓸 수 없다 |

reference를 통해 field에 접근할 때는 `*` 없이 `r.width`라고 씁니다.

## derive

```rust
#[derive(Debug, Clone, PartialEq)]
struct Rectangle {
    width: u32,
    height: u32,
}
```

struct 정의 위의 `#[derive(...)]`는 컴파일러에게 그 기능의 구현을 만들어 달라는 요청입니다.

| derive | 할 수 있게 되는 것 | 조건 |
|---|---|---|
| `Debug` | `{:?}`, `{:#?}`, `dbg!`로 출력 | 모든 field가 `Debug` |
| `Clone` | `.clone()`으로 사본 만들기 | 모든 field가 `Clone` |
| `Copy` | 대입과 함수 호출이 move 대신 복사 | 모든 field가 `Copy`. `Clone`도 함께 derive해야 한다 |
| `PartialEq` | `==`, `!=`로 비교 | 모든 field가 `PartialEq` |

- `{}`로 출력하는 `Display`는 derive할 수 없습니다. 직접 구현해야 합니다.
- `String`이나 `Vec` field가 하나라도 있으면 `Copy`는 derive할 수 없습니다.
- `Clone`을 derive해도 대입은 여전히 move입니다. 사본은 `.clone()`을 호출해야 생깁니다.

## `dbg!`

```rust
let width = dbg!(30 * scale);   // stderr: [src/main.rs:9:17] 30 * scale = 60
dbg!(&rect);                    // struct는 빌려준다
```

`dbg!`는 파일, 줄, 식, 값을 stderr로 출력하고 **값을 돌려줍니다.** 인자의 ownership을 가져가므로 `dbg!(rect)`는 `rect`를 move합니다.

## field 단위의 borrow

한 함수 안에서는 서로 다른 field를 따로 빌릴 수 있습니다.

```rust
let name = &player.name;
let score = &mut player.score;      // 다른 field라서 괜찮다
```

`&mut player`를 받는 함수를 호출하면 struct 전체를 빌리는 것이므로, `name`이 살아 있는 동안에는 호출할 수 없습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `#[derive(Debug)]` | 바로 아래 타입에 `Debug` 구현을 만들어 붙인다 |
| `{:?}` / `{x:?}` | `Debug` 형식으로 출력한다 |
| `{:#?}` | `Debug` 형식으로, field마다 줄을 바꿔 출력한다 |
| `dbg!(expr)` | 식과 값을 stderr로 출력하고 값을 돌려준다 |
| `fn f(mut p: Point)` | 값으로 받은 매개변수를 함수 안에서 바꿀 수 있다. 호출한 쪽과는 무관하다 |

## 리뷰어의 체크포인트

- **읽기만 하는 함수가 struct를 값으로 받는가.** `&`로 받아야 호출한 쪽이 계속 쓸 수 있습니다.
- **`&mut`로 받는 함수가 실제로 바꾸는가.** 바꾸지 않는다면 `&`로 충분하고, 호출하는 쪽의 제약도 줄어듭니다.
- **`Copy` struct를 값으로 받아서 고치는 함수.** 고친 것은 사본입니다. 결과를 돌려주거나 `&mut`로 받아야 합니다.
- **struct 전체에 걸린 `.clone()`.** field 하나만 필요한데 전부 복제하고 있지 않은지 봅니다.
- **`Debug`가 없는 struct.** 로그와 테스트 실패 메시지에 찍을 수 없습니다. 데이터를 담는 struct에는 대부분 붙입니다.
- **남아 있는 `dbg!`.** 디버깅 흔적입니다.
