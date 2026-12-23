## 한 줄 모델

**struct는 이름 붙은 field의 묶음이고, 각 field가 자기 값을 소유한다.**

struct를 move하면 field가 전부 따라갑니다. field 하나만 꺼내 move할 수도 있고, 그러면 struct는 그 field가 빠진 상태가 됩니다.

## 정의와 instance

```rust
struct User {
    name: String,
    active: bool,
}

let user = User {
    name: String::from("ferris"),
    active: true,
};
println!("{}", user.name);
```

- instance를 만들 때 **모든 field**에 값을 줘야 합니다. 기본값은 없습니다.
- field를 적는 순서는 정의와 달라도 됩니다. 이름으로 짝을 맞춥니다.
- 바꿀 수 있는지는 field가 아니라 **binding**에 붙습니다. `let mut user`이면 모든 field를 바꿀 수 있고, `let user`이면 하나도 바꿀 수 없습니다.

## 줄여 쓰는 문법 두 가지

```rust
let port = 8080;
let base = Config { host: String::from("localhost"), port, verbose: false };
//                                                   ^^^^ port: port 와 같다

let debug = Config { verbose: true, ..base };
//                                  ^^^^^^ 나머지 field는 base에서 가져온다
```

`..base`는 복사처럼 보이지만 **field마다 대입과 같은 규칙**을 따릅니다. `Copy` 타입인 field는 복사되고, `String` 같은 field는 move됩니다. 위 코드 뒤에 `base.port`는 쓸 수 있고 `base.host`는 쓸 수 없습니다.

## field에는 값을 소유하는 타입을 쓴다

```rust
struct User {
    name: &str,     // 컴파일 에러: lifetime이 필요하다
}
```

reference를 field로 두려면 lifetime이라는 표기가 필요합니다. 10장에서 다룹니다. 그 전까지는 `String`처럼 **값을 소유하는 타입**을 씁니다. 그런 struct는 어디로든 넘기고 돌려줄 수 있습니다.

## Tuple struct

```rust
struct Meters(f64);
struct Seconds(f64);

let d = Meters(100.0);
println!("{}", d.0);
```

field에 이름이 없는 struct입니다. `Meters`와 `Seconds`는 안에 든 것이 같은 `f64`여도 **서로 다른 타입**이라서, 한쪽을 다른 쪽 자리에 넘기면 컴파일 에러입니다. 단위나 ID처럼 섞이면 안 되는 값을 구분할 때 씁니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `struct User { name: String }` | field `name`을 가진 타입 `User`를 정의한다 |
| `User { name: n, active: true }` | instance를 만든다. 모든 field가 필요하다 |
| `user.name` | field를 읽는다 |
| `Config { port, ..base }` | `port`는 `port: port`의 줄임. 나머지는 `base`에서 move하거나 복사한다 |
| `struct Meters(f64);` | tuple struct. `m.0`으로 읽는다 |
| `struct Marker;` | field가 없는 struct. unit-like struct라고 부른다 |

## 리뷰어의 체크포인트

- **`..base` 뒤에 `base`를 다시 쓰는가.** 가져간 field 중에 `String`이나 `Vec`이 있으면 그 field는 move되었습니다.
- **field 하나만 꺼내 move하는 줄이 있는가.** `let name = user.name;` 뒤로는 `user` 전체를 쓸 수 없습니다. 읽기만 할 것이면 `&user.name`입니다.
- **같은 타입의 값이 나란히 있는가.** `fn f(a: f64, b: f64)`는 순서를 바꿔 넘겨도 컴파일됩니다. 타입을 나누면 컴파일러가 구분합니다.
- **`let mut`가 struct 전체에 필요한가.** field 하나를 바꾸려고 붙인 `mut`는 나머지 field도 전부 바꿀 수 있게 합니다.
- **field를 추가하면 어디가 깨지는가.** instance를 만드는 곳은 전부 컴파일 에러가 됩니다. `..base`를 쓴 곳만 조용히 넘어갑니다.
