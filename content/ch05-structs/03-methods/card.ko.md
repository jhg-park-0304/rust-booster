## 한 줄 모델

**method의 첫 매개변수가 그 method가 값에 하는 일을 말해 준다.** `&self`는 읽고, `&mut self`는 바꾸고, `self`는 가져갑니다.

## `impl` block

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn new(width: u32, height: u32) -> Self {      // associated function
        Self { width, height }
    }

    fn area(&self) -> u32 {                        // 읽는다
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {             // 바꾼다
        self.width *= factor;
        self.height *= factor;
    }

    fn into_square(self) -> Rectangle {            // 가져간다
        Rectangle::new(self.width, self.width)
    }
}
```

- `impl Rectangle { ... }` 안의 함수는 `Rectangle`에 속합니다.
- `Self`는 `impl` 대상 타입입니다. 여기서는 `Rectangle`과 같습니다.
- `new`는 키워드가 아닙니다. instance를 만들어 돌려주는 함수에 붙이는 관례적인 이름입니다.

## 첫 매개변수 네 가지

| 첫 매개변수 | 호출 | 호출하는 쪽의 조건 | 호출한 뒤 |
|---|---|---|---|
| `&self` | `rect.area()` | 없다 | 계속 쓸 수 있다 |
| `&mut self` | `rect.scale(2)` | `let mut`이어야 한다 | 계속 쓸 수 있다. 값이 바뀌었을 수 있다 |
| `self` | `rect.into_square()` | 없다 | **더 쓸 수 없다** |
| `self`가 없다 | `Rectangle::new(3, 4)` | instance가 필요 없다 | |

`mut self`는 `self`와 같은 뜻입니다. 가져온 값을 함수 안에서 고칠 수 있다는 것만 다릅니다.

## 호출하는 줄에는 borrow가 보이지 않는다

```rust
rect.area();        // Rectangle::area(&rect)
rect.scale(2);      // Rectangle::scale(&mut rect, 2)
rect.into_square(); // Rectangle::into_square(rect)
```

`.`으로 호출하면 컴파일러가 시그니처를 보고 `&`, `&mut`를 알아서 붙입니다. 편리하지만, 세 줄이 똑같이 생겼다는 뜻이기도 합니다. **`a.f()`가 `a`를 읽는지, 바꾸는지, 없애는지는 `f`의 시그니처를 봐야 압니다.**

## reference를 돌려주는 method

```rust
fn first(&self) -> &String {
    &self.messages[0]
}
```

돌려준 reference는 `self` 안의 값을 가리킵니다. 그 reference가 쓰이는 동안 `self`는 빌려진 상태로 남으므로, 그 사이에 `&mut self` method를 호출할 수 없습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `impl Rectangle { ... }` | `Rectangle`의 method와 associated function을 정의한다 |
| `Self` | `impl` 대상 타입 |
| `self.width` | 호출된 instance의 field |
| `Rectangle::new(3, 4)` | associated function 호출. `self`가 없는 함수다 |
| `a.f().g()` | `a.f()`의 결과에 `g`를 호출한다 |

## 리뷰어의 체크포인트

- **읽기만 하는 method가 `&mut self`를 받는가.** 호출하는 쪽에 `let mut`를 강요하고, 다른 borrow와 함께 쓸 수 없게 됩니다.
- **`self`를 받는 method는 의도된 것인가.** `close`, `into_...`, `build`처럼 값을 끝내거나 다른 것으로 바꾸는 method라면 맞습니다. 값을 읽기만 한다면 `&`를 빠뜨린 것입니다.
- **`new` 직후에 호출하면 안 되는 method가 있는가.** 있다면 그 규칙은 시그니처에 보이지 않습니다.
- **`-> &...` method의 결과를 변수에 담아 두는가.** 그 변수가 쓰이는 동안 `self`는 빌려져 있습니다.
- **field를 직접 고치는 코드가 method 밖에 있는가.** method가 지키려는 규칙을 우회합니다. field를 숨기는 방법은 7장에서 다룹니다.
