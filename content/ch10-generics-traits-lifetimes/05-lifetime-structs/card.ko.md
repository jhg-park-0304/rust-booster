## 한 줄 모델

**reference를 담은 struct는 빌린 원본보다 오래 살 수 없고, `<'a>`가 그 사실을 타입에 적는다.** lifetime이 적히지 않은 시그니처에도 lifetime은 있습니다. 세 가지 규칙이 채워 넣을 뿐입니다.

## reference를 담은 struct

```rust
struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn len(&self) -> usize {
        self.part.len()
    }
}
```

| 코드 | 읽는 법 |
|---|---|
| `struct Excerpt<'a>` | `Excerpt`는 `'a` 동안 유효한 무언가를 빌리고 있다 |
| `part: &'a str` | 그 무언가는 이 field가 가리키는 문자열이다 |
| `impl<'a> Excerpt<'a>` | `'a`를 선언하고 `Excerpt`에 넘긴다. generic의 `impl<T> Point<T>`와 같은 모양이다 |

`Excerpt` 값은 `part`가 가리키는 원본이 사라지기 전까지만 쓸 수 있습니다. struct에 넣었다고 해서 빌린 것이 소유한 것으로 바뀌지 않습니다.

`<'a>`는 번집니다. `Excerpt`를 field로 담는 struct, `Excerpt`를 돌려주는 함수, `Excerpt`의 `impl`에 모두 lifetime이 나타납니다.

## 생략 규칙

자주 쓰는 모양에서는 lifetime을 적지 않아도 됩니다. rustc가 다음 규칙으로 채웁니다.

| 순서 | 규칙 |
|---|---|
| 1 | 인자의 reference마다 서로 다른 lifetime을 하나씩 준다 |
| 2 | 인자의 lifetime이 하나뿐이면 결과의 reference가 모두 그것을 받는다 |
| 3 | 인자 중에 `&self`나 `&mut self`가 있으면 결과의 reference는 **`self`의** lifetime을 받는다 |

세 규칙을 적용하고도 결과의 lifetime이 정해지지 않으면 컴파일되지 않고, 직접 적어야 합니다.

| 시그니처 | 적용되는 규칙 | 결과가 묶이는 곳 |
|---|---|---|
| `fn first_word(s: &str) -> &str` | 2 | `s` |
| `fn longest(x: &str, y: &str) -> &str` | 정해지지 않는다 | 에러 |
| `fn announce(&self, msg: &str) -> &str` | 3 | `self`. `msg`가 아니다 |
| `fn default_name() -> &str` | 인자에 reference가 없다 | 에러 |

규칙은 본문을 보지 않습니다. 시그니처의 모양만 보고 채웁니다.

## `&self`의 lifetime과 struct의 `'a`

`Parser<'a>`의 method가 reference를 돌려줄 때 두 가지 lifetime이 있습니다.

| 시그니처 | 결과가 빌리는 것 | 결과를 쓸 수 있는 기간 |
|---|---|---|
| `fn rest(&self) -> &str` | `Parser` 값 | 그 `Parser`가 살아 있는 동안 |
| `fn rest(&self) -> &'a str` | `Parser`가 빌린 원본 | 원본이 살아 있는 동안. `Parser`가 사라져도 된다 |

struct가 빌려 온 것을 그대로 내주는 method라면 둘째가 더 넓게 쓰입니다.

## `'_`와 `'static`

| 코드 | 읽는 법 |
|---|---|
| `Line<'_>` | 여기에 lifetime이 있다. 이름은 붙이지 않고 생략 규칙에 맡긴다 |
| `impl Line<'_>` | `'a`를 쓸 일이 없는 `impl`에서 선언을 줄인 것 |
| `&'static str` | 프로그램이 끝날 때까지 유효한 `&str` |

문자열 literal은 `&'static str`입니다. 실행 파일 안에 들어 있어서 사라지지 않습니다. `'static`인 reference는 어떤 `'a` 자리에도 넣을 수 있습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `Excerpt<'a>` | `'a` 동안 유효한 것을 빌리고 있는 `Excerpt` |
| `fn f<'a, T>(x: &'a str, t: T) -> &'a str where T: Display` | lifetime, 타입 자리, bound가 함께 있는 시그니처. 각각 따로 읽는다 |
| `text.find(' ')` | 처음 나오는 빈칸의 위치를 `Option<usize>`로 돌려준다 |
| `doc.lines().next()` | 첫 줄을 `Option<&str>`로 돌려준다 |

## 리뷰어의 체크포인트

- **struct에 `<'a>`가 있으면** 무엇을 빌리는지, 그 원본을 누가 들고 있는지 찾는다. 원본보다 오래 살아야 하는 값이라면 빌릴 수 없고 `String`을 가져야 한다.
- **표기가 없는 method가 돌려주는 reference는 `self`에 묶여 있다.** 다른 인자에서 온 것이 아니다. struct가 빌려 온 원본을 내주는 method라면 `&'a`로 적는 것이 맞는지 본다.
- **`'static`이 보이면** literal이나 상수를 돌려주는 것인지, 에러를 없애려고 붙인 것인지 구분한다. 뒤의 경우는 그 함수에 넘길 수 있는 값이 literal로 좁아진다.
- **lifetime이 숨은 반환 타입.** `-> Line`만 보면 결과가 인자를 빌린다는 것이 보이지 않는다. `-> Line<'_>`로 적혀 있는지 본다.
- **lifetime이 얼마나 번졌는가.** struct 하나에 `<'a>`를 더하면 그 타입이 지나가는 모든 시그니처가 바뀐다.
