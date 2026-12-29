## 한 줄 모델

**destructuring pattern은 값을 만들 때 쓴 모양을 그대로 적어 조각마다 이름을 붙인다. 조각을 옮기는지 빌리는지는 pattern이 아니라 맞춰 보는 값이 정한다.**

```rust
let p = Point { x: 0, y: 7 };          // 만들 때
let Point { x, y } = p;                // 쪼갤 때. 같은 모양
```

## 모양별 문법

| 값 | pattern | 묶이는 이름 |
|---|---|---|
| struct | `Point { x, y }` | `x`, `y`. field 이름과 같은 변수 |
| struct, 이름 바꾸기 | `Point { x: a, y: b }` | `a`, `b` |
| struct, 일부는 비교 | `Point { x, y: 0 }` | `x`. `y`는 0과 비교만 한다 |
| tuple, tuple struct | `(a, b)`, `Celsius(d)` | 자리 순서대로 |
| unit variant | `Command::Quit` | 없음 |
| tuple 모양 variant | `Command::Write(text)` | `text` |
| struct 모양 variant | `Command::Move { dx, dy }` | `dx`, `dy` |
| 겹친 것 | `Command::Paint(Color::Rgb(r, g, b))` | `r`, `g`, `b` |

`field: 무엇`에서 콜론 오른쪽은 **또 하나의 pattern**입니다. 이름을 쓰면 묶고, literal을 쓰면 비교하고, 다른 struct나 enum의 pattern을 쓰면 한 겹 더 들어갑니다. 그래서 겹친 값도 한 pattern으로 풉니다.

없는 field 이름은 `E0026`, tuple 모양에서 개수가 다르면 `E0023`입니다. 둘 다 컴파일할 때 납니다.

## 옮기는가, 빌리는가

같은 pattern `Ticket { id, title, .. }`가 맞춰 보는 값에 따라 다른 일을 합니다.

| 맞춰 보는 값 | `title`의 타입 | 원래 값 |
|---|---|---|
| `ticket` (값) | `String` | `title`이 **옮겨졌다**. `ticket.title`을 쓰면 `E0382` |
| `&ticket` | `&String` | 그대로다 |
| `&mut ticket` | `&mut String` | 이름을 통해 바꿀 수 있다 |

- 값을 맞추면 `Copy`가 아닌 조각은 옮겨집니다. 옮겨지지 않은 field는 계속 쓸 수 있지만(partial move), 값 전체는 더 쓸 수 없습니다.
- reference를 `&` 없는 pattern에 맞추면 Rust가 reference를 따라 들어가 이름들을 reference로 묶습니다. `match self`, `for x in &items`, `if let Some(v) = map.get_mut(k)`이 모두 이 규칙으로 읽힙니다.
- `*`로 reference를 벗겨서 값으로 맞추면 조각을 옮기려 하게 되고, 빌린 값에서는 옮길 수 없습니다(`E0507`).

```rust
match *item { Item::Book { title, .. } => ... }    // E0507
match item  { Item::Book { title, .. } => ... }    // title: &String
```

## edition 2024: 빌리는 pattern 안에서는 `mut`, `ref`를 쓰지 않는다

reference를 `&` 없는 pattern에 맞추는 중에는 이름 앞에 `mut`나 `ref`를 붙일 수 없습니다.

```rust
for (name, mut count) in &stock { ... }
// error: cannot mutably bind by value within an implicitly-borrowing pattern
```

edition 2021에서는 컴파일됐고, `count`는 원본과 상관없는 **복사본**이었습니다. 원본을 바꾸는 것처럼 보이지만 바꾸지 않는 코드라서 2024에서 막았습니다.

## 리뷰어의 체크포인트

- **`match`가 값을 보는가 reference를 보는가.** `match x`와 `match &x`는 arm이 같아도 소유권이 다르다. 그 뒤에 `x`를 쓰는지 본다.
- **`Some(n)`이 확인하는 것은 "있다"뿐이다.** 안의 값이 음수인지, 비었는지는 pattern이 묻지 않는다.
- **literal이 든 arm의 순서.** `Point { x, y: 0 }`과 `Point { x: 0, y }`는 `(0, 0)`에서 겹친다. 위의 것이 이긴다.
- **`&mut`로 묶인 이름에 `*`를 붙여 쓰는가.** `*hp -= damage`는 원본을 바꾼다. 복사본을 바꾸는 코드와 한 글자 차이다.
