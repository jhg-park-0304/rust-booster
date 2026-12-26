## 한 줄 모델

**없을 수 있는 값의 타입은 `Option<T>`이고, `T`와는 다른 타입이다.** 안의 값을 쓰려면 없는 경우를 먼저 처리해야 합니다.

## `Option`

```rust
enum Option<T> {
    None,
    Some(T),
}
```

표준 라이브러리에 정의된 평범한 enum입니다. `<T>`는 안에 들어갈 타입의 자리이고, `Option<i32>`, `Option<String>`처럼 씁니다. 워낙 자주 쓰여서 `Option::` 없이 `Some(5)`, `None`이라고 적습니다.

Rust에는 null이 없습니다. `i32`라고 적힌 값은 언제나 숫자이고, `String`이라고 적힌 값은 언제나 문자열입니다. 없을 수 있다면 타입이 `Option<...>`로 바뀌고, 그 사실이 **시그니처에 보입니다.**

```rust
fn find(text: &str, c: char) -> Option<usize>     // 못 찾을 수 있다
fn connect(host: &str, timeout: Option<u32>)      // timeout은 생략할 수 있다
```

## 안의 값을 꺼내는 방법

| 코드 | `Some(n)`일 때 | `None`일 때 |
|---|---|---|
| `match x { Some(n) => ..., None => ... }` | 첫 번째 arm | 두 번째 arm |
| `x.unwrap_or(0)` | `n` | `0` |
| `x.unwrap()` | `n` | **panic** |
| `x.expect("이유")` | `n` | **panic**. 메시지에 이유가 나온다 |
| `x.is_some()` / `x.is_none()` | `true` / `false` | `false` / `true` |

`unwrap()`은 "여기서 `None`이면 프로그램이 죽어도 된다"는 선언입니다.

## 감싸기와 풀기는 자동으로 되지 않는다

```rust
fn half(n: i32) -> Option<i32> {
    if n % 2 == 0 { Some(n / 2) } else { None }
}
```

`i32`를 돌려주면서 반환 타입이 `Option<i32>`라면 `Some(...)`으로 직접 감싸야 합니다. 그래서 `Some`과 `None`이 보이는 곳이 곧 있는 값과 없는 값이 만들어지는 곳입니다.

## catch-all과 `_`

```rust
match roll {
    3 => add_hat(),
    7 => remove_hat(),
    other => move_by(other),    // 나머지 전부. 값을 other로 받는다
}

match roll {
    3 => add_hat(),
    _ => (),                    // 나머지 전부. 값은 쓰지 않고, 아무것도 하지 않는다
}
```

- 이름만 있는 pattern과 `_`는 무엇에든 맞습니다. **맨 아래에** 둡니다.
- 숫자나 문자열처럼 값이 끝없이 많은 타입을 `match`할 때는 반드시 필요합니다.
- enum에 `_`를 쓰면 **나중에 추가되는 variant가 조용히 그 arm으로 갑니다.** 빠진 경우를 잡아 주던 검사가 꺼집니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `Option<i32>` | `i32`가 있거나 없다 |
| `Some(5)` / `None` | 있는 값 / 없는 값 |
| `x.unwrap()` | 꺼낸다. 없으면 panic |
| `x.unwrap_or(d)` | 꺼낸다. 없으면 `d` |
| `_ => ...` | 나머지 전부 |
| `()` | unit. arm에서는 "아무것도 하지 않는다" |

## 리뷰어의 체크포인트

- **`unwrap()`과 `expect()`.** 무엇이 `Some`임을 보장하는가. 그 보장이 같은 함수 안에 보이는가. 사용자 입력, 파일, 네트워크에서 온 값이라면 보장이 없습니다.
- **`unwrap_or(기본값)`.** 기본값을 채운 뒤에는 원래 값이 없었다는 사실이 사라집니다. `0`점과 미응답처럼 구분해야 하는 경우가 아닌지 봅니다.
- **enum을 `match`하는 곳의 `_`.** 새 variant가 추가되면 어느 arm으로 가는지, 그 동작이 안전한 쪽인지 봅니다.
- **`Option`이 아닌 반환 타입.** 실패할 수 있는 함수가 `0`, `-1`, 빈 문자열을 "없음"의 뜻으로 돌려주고 있지 않은지 봅니다.
- **`match x`와 `match &x`.** `Option<String>`을 `match`한 뒤에 다시 쓰는지 봅니다.
