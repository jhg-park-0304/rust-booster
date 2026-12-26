## 한 줄 모델

**`Result<T, E>`는 "성공하면 `T`, 실패하면 `E`"를 값 하나로 돌려준다.** 실패할 수 있다는 것이 반환 타입에 보이고, 값을 꺼내 쓰려면 실패한 경우를 다뤄야 합니다.

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

모양은 `Option`과 같습니다. `None` 자리에 **왜 실패했는지**를 담은 `Err(e)`가 있습니다.

## 만들기

```rust
fn half(n: u32) -> Result<u32, String> {
    if n % 2 != 0 {
        return Err(format!("{n} is odd"));
    }
    Ok(n / 2)
}
```

성공한 값도 `Ok(...)`로 감쌉니다. 돌려줄 값이 없는 성공은 `Ok(())`이고, 그 함수의 타입은 `Result<(), E>`입니다.

## 다루기

| 코드 | `Ok(v)`일 때 | `Err(e)`일 때 |
|---|---|---|
| `match r { Ok(v) => ..., Err(e) => ... }` | 첫 arm | 둘째 arm |
| `if let Ok(v) = r { ... }` | 실행한다 | 건너뛴다. `e`는 버려진다 |
| `r.unwrap()` | `v` | **panic.** 메시지에 `e`가 나온다 |
| `r.expect("이유")` | `v` | **panic.** 이유와 `e`가 나온다 |
| `r.unwrap_or(d)` | `v` | `d`. `e`는 버려진다 |
| `r.ok()` | `Some(v)` | `None`. `e`는 버려진다 |
| `r.is_ok()`, `r.is_err()` | `true`, `false` | `false`, `true` |

## 에러의 타입

`E` 자리에 무엇을 두느냐가 호출한 쪽이 할 수 있는 일을 정합니다.

| `E` | 호출한 쪽이 할 수 있는 일 |
|---|---|
| `String` | 메시지를 보여 준다. 종류에 따라 다르게 처리하기는 어렵다 |
| 직접 만든 enum | `match`로 종류마다 다르게 처리한다 |
| 표준 라이브러리의 에러 타입 | 그 타입이 주는 method를 쓴다 |

```rust
enum AgeError {
    NotANumber,
    TooOld(u32),
}
```

## 표준 라이브러리가 돌려주는 `Result`

| 코드 | 타입 |
|---|---|
| `"42".parse::<i32>()` | `Result<i32, ParseIntError>` |
| `u8::try_from(300)` | `Result<u8, TryFromIntError>` |
| `std::fs::read_to_string("a.txt")` | `Result<String, std::io::Error>` |

`parse`는 엄격합니다. `" 8"`처럼 빈칸이 붙어 있으면 실패합니다. 먼저 `trim()`을 부릅니다.

## 쓰지 않은 `Result`

```rust
save(&data);
```

`save`가 `Result`를 돌려주는데 받지 않으면 rustc가 "unused `Result` that must be used"라고 경고합니다. 실패했는지 확인하지 않았다는 뜻입니다. `let _ = save(&data);`라고 쓰면 경고가 사라지고, 에러도 함께 사라집니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `text.parse::<i32>()` | `text`를 `i32`로 읽는다. `::<i32>`가 읽을 타입을 정한다 |
| `let n: Result<i32, _> = text.parse();` | 같은 일. 타입을 변수 쪽에 적었다 |
| `Ok(())` | 돌려줄 값이 없는 성공 |
| `Err(_)` | 어떤 에러든 받는 pattern. 에러 값을 쓰지 않는다 |
| `format!("bad: {x}")` | `println!`처럼 조립해서 `String`을 만든다 |

## 리뷰어의 체크포인트

- **`unwrap()`과 `expect()`.** `Option`과 같습니다. 무엇이 `Ok`임을 보장하는가.
- **에러가 버려지는 자리.** `unwrap_or(기본값)`, `.ok()`, `if let Ok`, `Err(_) => {}`, `let _ =`입니다. 실패했다는 사실이 정말 필요 없는지 봅니다.
- **실패한 뒤의 값.** 기본값으로 계속 진행한 결과가 어디로 가는가. 합계, 저장, 청구라면 틀린 값이 조용히 들어갑니다.
- **에러 타입.** 호출한 쪽이 실패의 종류를 구분해야 하는데 `String`이면, 메시지 글자를 비교하게 됩니다.
- **에러에 담긴 정보.** 어떤 값이, 몇 번째에서 실패했는지 호출한 쪽이 알 수 있는가.
