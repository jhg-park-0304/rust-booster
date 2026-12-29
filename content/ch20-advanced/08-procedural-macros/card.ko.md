## 한 줄 모델

**procedural macro는 코드(`TokenStream`)를 받아 코드를 돌려주는 Rust 함수다. 프로그램이 아니라 컴파일러가, 프로그램을 빌드하는 동안 실행한다.**

```rust
#[proc_macro_derive(HelloMacro)]
pub fn hello_macro_derive(input: TokenStream) -> TokenStream {
    let ast: syn::DeriveInput = syn::parse(input).unwrap();   // token을 읽어 구조로
    let name = &ast.ident;
    quote! {                                                  // 구조를 다시 token으로
        impl HelloMacro for #name { /* ... */ }
    }
    .into()
}
```

`macro_rules!`가 "이 모양이면 저 코드로" 바꾸는 규칙이라면, 이것은 보통의 코드입니다. field를 세고, 조건을 따지고, 에러 문장을 고를 수 있습니다.

## 세 종류

| | 붙이는 모양 | 받는 것 | 돌려준 코드는 |
|---|---|---|---|
| derive | `#[derive(HelloMacro)]` | struct, enum, union | 원래 코드 **옆에 더해진다** |
| attribute | `#[route(GET, "/")]` | 괄호 안의 내용, 그리고 붙은 item | 원래 item을 **대신한다** |
| function-like | `sql!(SELECT * FROM posts)` | 괄호 안의 token | 부른 자리를 대신한다 |

derive는 원래 struct를 바꿀 수 없습니다. attribute는 무엇이든 할 수 있어서, 함수의 본문을 옮기거나 아예 없앨 수도 있습니다. 리뷰할 때 더 조심해서 볼 쪽은 attribute입니다.

## crate가 나뉘는 이유

컴파일러가 실행하려면 먼저 빌드되어 있어야 합니다. 그래서 macro는 자기 crate를 가집니다.

```toml
# hello_macro_derive/Cargo.toml
[lib]
proc-macro = true
```

- 정의한 crate 안에서는 그 macro를 쓸 수 없습니다. 테스트는 `tests/`에 적습니다.
- proc-macro crate는 macro만 `pub`으로 내놓습니다. trait은 다른 crate에 둡니다. `serde`와 `serde_derive`처럼 짝을 이루고, 앞의 것이 뒤의 것을 다시 내보냅니다.

## syn과 quote

표준 라이브러리는 token만 줍니다. 두 crate가 사실상의 표준입니다.

| crate | 하는 일 |
|---|---|
| `syn` | token을 `DeriveInput`, `ItemFn` 같은 구조로 읽는다 |
| `quote` | `quote! { ... }` 안의 코드를 token으로 만든다. `#name`은 변수를 넣고, `#( ... ),*`는 되풀이한다 |

이 앱은 두 crate를 이미 연결해 두었습니다. 자기 프로젝트에서는 `[dependencies]`에 적어야 합니다.

## 알아야 할 것 넷

**1. macro는 타입을 모른다.** 이름을 해석하고 타입을 검사하기 전에 실행됩니다. `UserId`라고 적혀 있으면 `UserId`라는 글자만 압니다.

**2. 만든 코드는 부른 쪽에서 해석된다.** `HelloMacro`라는 이름을 부른 crate에서 찾습니다. 남에게 내놓을 macro는 `::hello_macro::HelloMacro`처럼 전체 경로를 적습니다.

**3. generic은 저절로 따라오지 않는다.** `impl #name`은 `Page<T>`에서 깨집니다. `ast.generics.split_for_impl()`을 씁니다.

**4. 에러도 macro의 일이다.** `unwrap()`과 `panic!`은 derive 줄을 가리키며 `panicked`라고 말합니다. `syn::Error::new_spanned(token, "...")`는 잘못된 자리를 가리키며 적은 문장으로 말합니다.

## 비용

- **컴파일 시간.** macro crate와 `syn`을 먼저 빌드하고, 붙인 자리마다 macro를 실행합니다.
- **신뢰.** macro는 빌드하는 컴퓨터에서 도는 프로그램입니다. 파일을 읽을 수도, 네트워크를 쓸 수도 있습니다. 의존성을 더할 때 그만큼 살펴봅니다.
- **읽기.** 펼친 코드는 저장소에 없습니다. `cargo expand`로 봅니다.

## 리뷰어의 체크포인트

- generic 함수, trait의 default method, `macro_rules!`로는 안 되는가.
- 지원하지 않는 모양(enum, tuple struct, generic)에서 무엇이 일어나는가.
- attribute macro가 본문을 옮긴다면 `return`, `?`, `.await`의 뜻이 그대로인가.
- 만든 코드가 이름을 전체 경로로 적는가.
- 타입을 글자로 짐작하는 곳이 있는가(`"Option"`으로 시작하는지 보는 것 등).
