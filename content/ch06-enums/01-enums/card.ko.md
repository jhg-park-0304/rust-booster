## 한 줄 모델

**enum 값은 variant 가운데 정확히 하나다. 안에 든 데이터는 어느 variant인지 확인한 뒤에만 꺼낼 수 있다.**

struct가 "A **그리고** B"라면 enum은 "A **또는** B"입니다.

## 정의

```rust
enum Shape {
    Circle(u32),                          // 값 하나
    Rect { width: u32, height: u32 },     // 이름 붙은 field
    Dot,                                  // 데이터 없음
}

let a = Shape::Circle(2);
let b = Shape::Rect { width: 2, height: 5 };
let c = Shape::Dot;
```

- variant마다 **다른 종류, 다른 개수**의 데이터를 가질 수 있습니다.
- `a`, `b`, `c`는 모두 같은 타입 `Shape`입니다. 한 배열에 담고 한 매개변수로 받을 수 있습니다.

## `match`

```rust
fn area(shape: &Shape) -> u32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
        Shape::Rect { width, height } => width * height,
        Shape::Dot => 0,
    }
}
```

- 위에서부터 차례로 확인하고, **처음 맞는 arm 하나만** 실행합니다.
- pattern 안의 이름(`radius`, `width`)에 variant 안의 값이 들어갑니다. 그 이름은 그 arm 안에서만 쓸 수 있습니다.
- `match`는 expression입니다. 모든 arm이 같은 타입의 값을 내야 합니다.
- **모든 variant를 다뤄야 컴파일됩니다.** enum에 variant를 추가하면 그것을 `match`하는 모든 곳이 컴파일 에러가 됩니다.

## `match`와 ownership

| 코드 | pattern 안의 이름이 받는 것 | `match` 뒤의 원래 값 |
|---|---|---|
| `match value { ... }` | 값. `String`이면 move된다 | 꺼낸 부분은 쓸 수 없다 |
| `match &value { ... }` | reference | 그대로다 |

읽기만 할 것이면 `match &value`로 씁니다. 매개변수가 이미 `&Shape`라면 그냥 `match shape`입니다.

## enum도 타입이다

struct에 하던 것을 그대로 할 수 있습니다.

```rust
#[derive(Debug, PartialEq)]
enum Light {
    Red,
    Green,
}

impl Light {
    fn next(&self) -> Light {
        match self {
            Light::Red => Light::Green,
            Light::Green => Light::Red,
        }
    }
}
```

`==`로 비교하려면 `PartialEq`를 derive해야 합니다. `match`에는 필요 없습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `enum Light { Red, Green }` | 값이 `Red` 또는 `Green`인 타입 |
| `Light::Red` | variant. 그 값을 만든다 |
| `Shape::Circle(2)` | 데이터를 가진 variant의 값을 만든다 |
| `match x { P => e, ... }` | `x`가 pattern `P`에 맞으면 `e` |
| `Shape::Circle(r) => ...` | `Circle`이면 안의 값을 `r`이라 부르고 오른쪽을 실행한다 |
| `Shape::Rect { width, height } => ...` | `Rect`이면 두 field를 같은 이름으로 꺼낸다 |

## 리뷰어의 체크포인트

- **`match`가 값을 가져가는가.** `match x`의 pattern에 `String`이나 `Vec`을 받는 이름이 있으면 `x`에서 move됩니다. 읽기만 한다면 `match &x`입니다.
- **enum을 `==`와 `else`로 나누는가.** `else`에는 지금 있는 variant뿐 아니라 앞으로 추가될 variant도 전부 들어갑니다.
- **`bool` 여러 개나 문자열로 상태를 표현하는가.** `"active"`, `"suspended"` 같은 문자열은 오타가 컴파일됩니다. enum이면 컴파일러가 잡습니다.
- **variant에 넣어야 할 데이터가 밖에 있는가.** 특정 상태에서만 의미가 있는 값은 그 variant 안에 둡니다.
- **arm의 값이 임시로 채운 것인가.** 컴파일 에러를 없애려고 넣은 `0`이나 빈 문자열이 실제로 맞는 값인지 봅니다.
