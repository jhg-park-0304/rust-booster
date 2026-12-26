## 한 줄 모델

**trait은 "이 method들을 갖고 있다"는 약속에 붙인 이름이다.** 타입은 `impl Trait for Type`으로 그 약속을 지킵니다.

```rust
trait Summary {
    fn author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.author())
    }
}

impl Summary for Post {
    fn author(&self) -> String {
        format!("@{}", self.username)
    }
}
```

## 두 종류의 method

| | trait 안의 모양 | 구현하는 타입이 할 일 |
|---|---|---|
| 필수 method | `fn author(&self) -> String;` 세미콜론으로 끝난다 | 반드시 쓴다. 빠지면 컴파일되지 않는다 |
| default method | `fn summarize(&self) -> String { ... }` 본문이 있다 | 쓰지 않으면 trait의 본문을 쓴다. 쓰면 그 타입의 본문이 대신한다 |

default method는 같은 trait의 다른 method를 부를 수 있습니다. 위의 `summarize`는 `author`를 부르므로, 타입은 `author`만 구현해도 `summarize`를 얻습니다.

## `impl` 블록 두 가지

| 코드 | 담을 수 있는 것 |
|---|---|
| `impl Post { ... }` | 이 타입만의 method. 무엇이든 쓸 수 있다 |
| `impl Summary for Post { ... }` | `Summary`에 있는 method만. 다른 method를 넣으면 컴파일되지 않는다 |

## trait의 method를 부르려면

**그 trait이 scope에 있어야 합니다.** 타입이 trait을 구현했더라도, 부르는 파일에서 `use`로 trait을 가져오지 않으면 method가 없다고 나옵니다.

```rust
use shapes::Area;   // 이 줄이 있어야 square.area()를 부를 수 있다
```

`ToString`, `Clone`, `PartialEq`, `PartialOrd`처럼 어디서나 쓰는 표준 trait은 언제나 scope에 있습니다. `Display`는 `{}`가 대신 부르므로 `use` 없이 출력할 수 있습니다.

## 누가 구현할 수 있나

trait이나 타입 중 **적어도 하나는 내 crate의 것**이어야 합니다.

| trait | 타입 | 구현할 수 있는가 |
|---|---|---|
| 내 것 | 내 것 | 된다 |
| 내 것 (`Describe`) | 남의 것 (`Vec<i32>`) | 된다 |
| 남의 것 (`Display`) | 내 것 (`Money`) | 된다 |
| 남의 것 (`ToString`) | 남의 것 (`Vec<i32>`) | **안 된다** |

이 규칙 덕분에 한 프로그램 안에서 "이 타입의 이 trait 구현"은 하나뿐입니다. 어떤 crate를 추가해도 다른 crate의 동작이 바뀌지 않습니다.

## derive

```rust
#[derive(Debug, Clone, PartialEq, PartialOrd)]
struct Player {
    name: String,
    score: u32,
}
```

`derive`는 rustc가 `impl`을 대신 써 주는 것입니다. 써 주는 내용은 정해져 있습니다.

| trait | 쓰는 곳 | derive가 만드는 동작 |
|---|---|---|
| `Debug` | `{:?}` | field 이름과 값을 모두 보여 준다 |
| `Clone` | `.clone()` | field를 하나씩 복제한다 |
| `PartialEq` | `==`, `!=` | 모든 field가 같으면 같다 |
| `PartialOrd` | `<`, `>` | **field를 위에서부터** 비교한다. 첫 field가 같을 때만 다음 field를 본다 |

enum에 `PartialOrd`를 derive하면 **위에 적힌 variant가 작습니다.**

`Display`(`{}`)는 derive할 수 없습니다. 사용자에게 보여 줄 모양은 타입마다 다르므로 직접 구현합니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `trait Summary { ... }` | `Summary`라는 약속을 정의한다 |
| `impl Summary for Post { ... }` | `Post`가 `Summary`를 이렇게 지킨다 |
| `impl fmt::Display for Money` | `Money`를 `{}`로 출력하는 방법 |
| `fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result` | `Display`가 요구하는 method. 모양은 언제나 같다 |
| `write!(f, "{}", self.x)` | `println!`처럼 조립해서 `f`에 쓴다 |
| `{:02}` | 두 자리로 맞추고 빈 자리는 0으로 채운다 |

## 리뷰어의 체크포인트

- **이 method는 어디서 왔는가.** 타입의 `impl`인지, trait의 `impl`인지, trait의 default 본문인지 본다. 같은 `x.summarize()`라도 타입마다 다른 본문이 실행된다.
- **default method가 기대는 것.** default 본문이 부르는 필수 method가 무엇인지 본다. 필수 method를 대충 구현하면 default method의 결과도 틀어진다.
- **derive한 순서 비교.** `PartialOrd`의 뜻은 field가 적힌 순서다. field 순서를 바꾸는 변경은 정렬 결과를 바꾼다.
- **`Display`와 `Debug`.** `{}`는 사용자에게 보이는 글이고 `{:?}`는 개발자가 보는 글이다. 사용자에게 가는 메시지에 `{:?}`가 있는지 본다.
- **trait이 `use`되어 있는가.** method가 없다는 에러가 구현이 없어서인지, trait을 가져오지 않아서인지 구분한다.
