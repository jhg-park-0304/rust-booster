## 한 줄 모델

**`struct`로 감싸면 새 타입이고, `type`은 별명이다. `!`는 돌아오지 않는 식의 타입이고, 크기를 모르는 타입은 pointer 뒤에만 있다.**

## newtype과 alias

```rust
struct UserId(u64);       // 새 타입. u64와도, OrderId와도 섞이지 않는다
type UserId = u64;        // 별명. u64 그 자체다
```

| | newtype | alias |
|---|---|---|
| 다른 id와 섞어 쓰면 | `E0308` | 그대로 컴파일된다 |
| trait을 따로 구현 | 된다 | 원래 타입에 구현하는 것과 같다 |
| 안쪽 타입의 method | 직접 열어야 한다 | 모두 쓸 수 있다 |
| 알맞은 자리 | 뜻이 다른 값, 지켜야 할 조건이 있는 값 | 길고 되풀이되는 타입 |

**alias는 아무것도 지켜 주지 않습니다.** `Kilometers`라는 이름이 붙은 `i32`는 `i32`와 자유롭게 더해집니다.

alias가 좋은 자리는 두 곳입니다.

```rust
type Thunk = Box<dyn Fn() + Send + 'static>;
type Result<T> = std::result::Result<T, std::io::Error>;    // std::io::Result<T>가 이것이다
```

newtype은 안쪽을 감추는 데도 씁니다. field를 private으로 두면 만드는 길이 정해진 함수뿐이어서, "이 타입의 값이 있다"가 "검사를 통과했다"는 뜻이 됩니다.

## `!`: 돌아오지 않는다

`!`(never type)는 값이 하나도 없는 타입입니다. `return`, `break`, `continue`, `panic!()`, `todo!()`, `process::exit()`, `break` 없는 `loop`의 타입입니다.

```rust
let guess: u32 = match text.parse() {
    Ok(n) => n,               // u32
    Err(_) => continue,       // !  ->  u32 자리에 올 수 있다
};
```

도달해도 값이 나올 일이 없으므로 `!`는 어떤 타입 자리에도 들어갑니다. `()`는 다릅니다. 돌아오기는 하는데 줄 것이 없는 것이라 `u32` 자리에 올 수 없습니다.

```text
Err(e) => { eprintln!("{e}"); }                     // ()  ->  E0308
Err(e) => { eprintln!("{e}"); process::exit(2); }   // !   ->  된다
```

함수의 반환 타입으로 쓰면 "이 함수는 돌아오지 않는다"는 약속입니다. 서버의 main loop나 에러를 찍고 끝내는 함수가 `-> !`입니다.

## 크기를 모르는 타입

`str`, `[T]`, `dyn Trait`은 값마다 크기가 달라서 컴파일할 때 크기를 모릅니다. 이런 타입의 값은 변수에 직접 담거나 인자로 넘길 수 없고, **항상 pointer 뒤에** 둡니다. `&str`, `Box<dyn Fn()>`, `Rc<str>`처럼요.

이때 pointer는 두 칸입니다. 주소와 함께 길이(`str`, `[T]`) 또는 vtable(`dyn Trait`)을 갖고 다닙니다.

크기를 아는 타입에는 `Sized` trait이 자동으로 붙습니다. 그리고 모든 generic parameter에는 `Sized` 조건이 **숨어 있습니다.**

```rust
fn show<T: Display>(t: &T)             // 사실은 T: Display + Sized. str을 받지 못한다
fn show<T: Display + ?Sized>(t: &T)    // 숨은 조건을 뗀다. str, [u8], dyn Display도 된다
```

`?Sized`를 붙이면 본문에서 `T`를 값으로 다룰 수 없고 `&T`, `Box<T>`처럼 pointer로만 다룹니다.

## 리뷰어의 체크포인트

- id, 금액, 단위에 `type`을 썼는가. 섞이면 안 되는 값이라면 newtype이어야 한다.
- 인자에 같은 타입이 둘 이상 나란히 있는가(`fn cancel(u64, u64)`). 순서를 바꿔 불러도 컴파일된다.
- newtype의 field가 `pub`인가. 누구나 검사 없이 만들 수 있다.
- alias가 중요한 것을 감추는가. `type Shared = Arc<Mutex<State>>`는 편하지만, `clone()`이 무엇을 하는지가 이름에서 사라진다.
- `todo!()`나 `unimplemented!()`가 남아 있는가. 타입이 맞으므로 컴파일러는 말하지 않는다.
- 빌려 쓰기만 하는 generic 함수가 `&str`을 받지 못해서 부르는 쪽이 `&String`을 만들고 있지 않은가.
