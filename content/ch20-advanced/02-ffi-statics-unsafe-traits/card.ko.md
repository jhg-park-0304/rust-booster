## 한 줄 모델

**rustc가 볼 수 없는 것과 만나는 자리에는 `unsafe`가 있고, 그 `unsafe`가 어디에 붙었는지가 누가 책임지는지를 말한다.**

| 쓴 것 | 뜻 | 책임지는 사람 |
|---|---|---|
| `unsafe extern "C" { ... }` | 적은 signature가 진짜와 같다 | 선언한 사람 |
| `unsafe { strlen(p) }` | 이번 인자가 조건을 만족한다 | 부르는 사람 |
| `unsafe trait T` | 구현에 지켜야 할 조건이 있다 | 구현하는 사람 |
| `unsafe impl T for X` | `X`는 그 조건을 만족한다 | 구현한 사람 |
| `#[unsafe(no_mangle)]` | 이 이름이 다른 symbol과 겹치지 않는다 | 이름을 정한 사람 |

## 다른 언어의 함수 부르기

```rust
unsafe extern "C" {
    safe fn abs(input: i32) -> i32;                  // 어떤 인자로도 괜찮다고 선언
    fn strlen(text: *const c_char) -> usize;         // 표시가 없으면 unsafe
}

println!("{}", abs(-3));
println!("{}", unsafe { strlen(c"rust".as_ptr()) });
```

`"C"`는 함수를 부르는 방식(ABI)의 이름입니다. rustc는 이 signature를 C 쪽과 **대조하지 않습니다.** 틀리게 적어도 컴파일되고 link되며, 부르는 순간 UB가 됩니다. 실제 프로젝트에서는 손으로 적지 않고 C header에서 만들어 내는 도구(`bindgen`)를 씁니다.

문자열을 넘길 때는 `&str`이 아니라 `CStr`/`CString`입니다. C 문자열은 길이가 없고 0 byte에서 끝나기 때문입니다.

```rust
let text = CString::new(name)?;          // 안에 0 byte가 있으면 Err
unsafe { strlen(text.as_ptr()) }         // text가 살아 있는 동안만

let p = CString::new(name)?.as_ptr();    // 잘못: 이 줄이 끝나면 CString이 drop된다
```

## 다른 언어에서 부를 수 있는 함수

```rust
#[unsafe(no_mangle)]
pub extern "C" fn add_tax(cents: i64) -> i64 { ... }
```

`no_mangle`은 컴파일러가 함수 이름을 바꾸지 않게 합니다. 이름이 그대로 나가면 다른 library의 같은 이름과 부딪힐 수 있어서 attribute에 `unsafe`가 붙습니다. 함수 자체는 평범한 safe 함수입니다.

## 전역 변수

`static`은 프로그램 내내 같은 자리에 있는 값이고, `const`는 쓸 때마다 새로 만들어지는 값입니다.

`static mut`은 읽는 것도 쓰는 것도 `unsafe`입니다. 여러 thread가 동시에 건드리면 data race이고 UB이기 때문입니다. edition 2024에서는 `static mut`의 **reference를 만드는 것**이 에러입니다. `println!("{COUNTER}")`도 여기에 걸립니다.

대부분 `static mut`은 필요 없습니다.

| 전역에 둘 것 | 쓸 타입 |
|---|---|
| 수나 flag 하나 | `static N: AtomicU32` |
| 함께 바뀌는 상태 | `static S: Mutex<State>` |
| 한 번 만들고 읽기만 하는 값 | `static C: LazyLock<Config>` |

## unsafe trait

trait의 method 가운데 하나라도 **컴파일러가 확인할 수 없는 조건**이 있으면 trait이 `unsafe`가 됩니다. `Send`와 `Sync`가 대표입니다. field가 모두 `Send`이면 자동으로 붙고, raw pointer가 있으면 붙지 않아서 직접 `unsafe impl`을 써야 합니다.

## union

모든 field가 같은 메모리를 씁니다. 지금 무엇이 들었는지 기록하지 않으므로 쓰기는 safe, 읽기는 `unsafe`입니다. C와 주고받을 때만 쓰고, Rust 안에서는 `enum`을 씁니다.

## Miri: 실행해 보며 UB를 찾는 도구

```text
rustup +nightly component add miri
cargo +nightly miri test
```

Miri는 프로그램을 한 단계씩 실행하면서 규칙을 어긴 순간을 짚어 줍니다. 해제된 메모리 읽기, 범위를 벗어난 pointer, data race, 채우지 않은 메모리 읽기를 잡습니다. 이 장의 문제에 나오는 UB 메시지는 모두 Miri의 출력입니다.

한계도 분명합니다. **실행된 길만** 봅니다. 테스트가 지나가지 않은 경로의 UB는 모르고, C 함수의 안쪽도 보지 못합니다. Miri가 잡으면 확실히 버그이지만, 조용하다고 해서 안전하다는 증명은 아닙니다.

## 리뷰어의 체크포인트

- `extern`의 `safe fn`이 정말 **모든** 인자에 대해 안전한가. pointer를 받는 함수라면 거의 아니다.
- C에 넘긴 pointer의 원본이 호출이 끝날 때까지 살아 있는가. `CString::new(..)?.as_ptr()`를 한 줄에 쓰지 않았는가.
- `static mut`이 atomic, `Mutex`, `LazyLock`으로 되지 않는 이유가 있는가.
- `unsafe impl Send`나 `unsafe impl Sync`에 근거가 적혀 있는가. "컴파일 에러가 나서 붙였다"는 근거가 아니다.
- `unsafe`가 있는 module의 테스트를 CI에서 Miri로도 돌리는가.
