## 한 줄 모델

**`String`은 UTF-8로 인코딩한 byte를 담은 `Vec`이다.** 길이와 위치는 byte로 세고, 글자 단위로 보려면 `.chars()`를 거칩니다.

## 한 글자가 한 byte가 아니다

| 글자 | UTF-8 byte 수 |
|---|---|
| `a` | 1 |
| `é` | 2 |
| `한` | 3 |
| `🦀` | 4 |

`"rust".len()`은 4이고 `"러스트".len()`은 9입니다. `len()`은 글자 수가 아닙니다.

## 문자열을 보는 세 가지 단위

| 단위 | 얻는 방법 | 비고 |
|---|---|---|
| byte | `s.len()`, `s.bytes()` | 메모리에 실제로 있는 것 |
| `char` | `s.chars()` | Unicode code point 하나. byte 1개에서 4개 |
| 사람이 보는 글자 | 표준 라이브러리에 없다 | `char` 여러 개가 한 글자로 보일 수 있다 |

세 번째가 따로 있다는 점이 중요합니다. `한`은 `char` 하나로도 적을 수 있고, 자모 `ᄒ`, `ᅡ`, `ᆫ` 세 개를 이어서도 적을 수 있습니다. 화면에는 똑같이 보이고, byte도 `char` 수도 다릅니다.

## index가 없는 이유

```rust
let s = String::from("hello");
let h = s[0];       // 컴파일 에러
```

`s[0]`이 byte를 뜻하는지 글자를 뜻하는지 정할 수 없고, 글자라면 앞에서부터 세어야 해서 `Vec`의 index처럼 바로 찾을 수 없습니다. Rust는 어느 쪽을 원하는지 적게 합니다.

| 코드 | 돌려주는 것 |
|---|---|
| `s.chars().next()` | 첫 `char`. `Option<char>` |
| `s.chars().nth(i)` | `i`번째 `char`. `Option<char>`. 앞에서부터 센다 |
| `s.as_bytes()[i]` | `i`번째 byte. `u8` |
| `&s[a..b]` | byte `a`부터 `b` 앞까지의 `&str`. 글자 경계가 아니면 **panic** |

## 만들고 붙이기

```rust
let mut s = String::from("ab");
s.push('c');                    // char 하나
s.push_str("de");               // &str
let t = s + "!";                // s가 move된다
let u = format!("{t}-{}", 1);   // 아무것도 move하지 않는다
```

`+`의 왼쪽은 `String`이고 오른쪽은 `&str`입니다. 왼쪽의 buffer를 그대로 가져다가 뒤에 덧붙이므로, 왼쪽 변수는 그 뒤에 쓸 수 없습니다.

## 제자리에서 바꾸는 method와 새 값을 돌려주는 method

| | method |
|---|---|
| 제자리에서 바꾼다 (`&mut self`) | `push`, `push_str`, `insert`, `truncate`, `clear` |
| 새 값을 돌려준다 (`&self`) | `to_uppercase`, `to_lowercase`, `replace`, `trim`, `repeat` |

아래 줄의 method는 돌려준 값을 받지 않으면 아무 일도 하지 않은 것과 같습니다. rustc가 warning으로 알려 줍니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `'a'` / `"a"` | `char` 하나 / 문자열 |
| `s.chars()` | `char`를 하나씩 내준다. `for c in s.chars()` |
| `s.chars().count()` | `char`의 수 |
| `s.char_indices()` | `(시작 byte 위치, char)`를 하나씩 내준다 |
| `c.len_utf8()` | 이 `char`가 차지하는 byte 수 |
| `format!("{a}{b}")` | `println!`과 같은 형식으로 `String`을 만든다 |
| `"\u{d55c}"` | code point 번호로 적은 글자. 이것은 `한` |

## 리뷰어의 체크포인트

- **`.len()`이 글자 수로 쓰이는 곳.** 길이 제한, 자르기, 줄 맞추기에서 byte 수를 글자 수로 착각하고 있지 않은지 봅니다.
- **`&s[a..b]`의 `a`와 `b`.** `find`나 `char_indices`가 돌려준 위치면 글자 경계입니다. 상수나 `len() - n`처럼 계산한 값이면 ASCII가 아닌 입력에서 panic할 수 있습니다.
- **테스트 데이터.** 전부 ASCII인가. 한글, 악센트, emoji가 하나라도 있는가.
- **`==`로 비교하는 문자열의 출처.** 파일 이름과 사용자 입력은 같아 보여도 byte가 다를 수 있습니다.
- **결과를 버린 `trim()`, `to_uppercase()`, `replace()`.** warning을 확인합니다.
- **loop 안의 `s = s + ...`.** `push_str`이나 `format!`이 의도를 더 잘 드러냅니다.
