## 한 줄 모델

**`*y`는 `*(y.deref())`다. `Deref`를 구현한 타입은 reference가 쓰이는 자리에 대신 쓸 수 있고, 타입이 맞을 때까지 컴파일러가 `deref` 호출을 끼워 넣는다.**

## `*`: 주소를 따라간다

reference는 값이 아니라 주소입니다. 값과 비교하려면 `*`로 따라가야 합니다.

```rust
let x = 5;
let y = &x;

assert_eq!(5, *y);   // OK
assert_eq!(5, y);    // E0277: can't compare `{integer}` with `&{integer}`
```

`Box<T>`에도 `*`를 똑같이 쓸 수 있습니다. `let y = Box::new(x);`로 바꿔도 `*y`는 `5`입니다.

## Deref trait

직접 만든 타입에 `*`를 쓰려면 `Deref`를 구현합니다.

```rust
use std::ops::Deref;

struct MyBox<T>(T);

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &T {
        &self.0
    }
}
```

| 부분 | 뜻 |
|---|---|
| `type Target = T;` | `*`를 쓰면 무엇이 나오는가 |
| `fn deref(&self) -> &T` | 안쪽 값의 **reference**를 돌려준다 |

`deref`가 값이 아니라 reference를 돌려주는 것은 ownership 때문입니다. 값을 돌려주면 `*y`를 쓸 때마다 안쪽 값이 밖으로 옮겨집니다. 그래서 컴파일러는 `*y`를 `*(y.deref())`로 바꿉니다. `deref`로 reference를 얻고, 그 reference를 보통의 `*`로 따라갑니다.

`Deref`가 없으면 `*y`는 `E0614`(cannot be dereferenced)입니다.

## deref coercion

`Deref`를 구현한 타입의 reference는, 함수나 method의 인자로 넘길 때 **`Target`의 reference로 자동으로 바뀝니다.**

```rust
fn hello(name: &str) { ... }

let m = MyBox::new(String::from("Rust"));
hello(&m);            // &MyBox<String> -> &String -> &str
```

| 단계 | 누구의 `Deref` |
|---|---|
| `&MyBox<String>` → `&String` | `MyBox<T>`의 것. `Target = T` |
| `&String` → `&str` | 표준 library의 `String`의 것. `Target = str` |

deref coercion이 없었다면 `hello(&(*m)[..])`라고 써야 했습니다. 몇 번 끼워 넣을지는 컴파일할 때 정해지므로 실행 비용은 없습니다.

method 호출의 `.`도 같은 일을 합니다. `m.len()`은 `MyBox`에 `len`이 없으면 `deref`를 따라가 `String`의 `len`을 찾습니다.

## mutability에 따른 세 규칙

| 가진 것 | 바뀔 수 있는 것 | 필요한 trait |
|---|---|---|
| `&T` | `&U` | `T: Deref<Target = U>` |
| `&mut T` | `&mut U` | `T: DerefMut<Target = U>` |
| `&mut T` | `&U` | `T: Deref<Target = U>` |
| `&T` | `&mut U` | **없다. 절대 바뀌지 않는다** |

`&mut`에서 `&`로는 내려갈 수 있지만 반대는 안 됩니다. `&T`가 있다는 것은 다른 `&T`도 있을 수 있다는 뜻이고, 거기서 `&mut`를 만들면 borrow 규칙이 깨집니다.

## 리뷰어의 체크포인트

- **parameter 타입이 `&String`, `&Vec<T>`, `&Box<T>`인 함수.** `&str`, `&[T]`, `&T`로 받으면 같은 본문으로 더 많은 호출자를 받는다. `String`, `Box<String>`, `Rc<String>`이 모두 `&str`로 넘어간다.
- **`&*x`, `&(*x)[..]`, `x.as_ref()`가 인자 자리에 쓰인 코드.** 대개 `&x`로 충분하다.
- **컴파일러가 `deref`를 끼워 넣는다는 것을 기억한다.** 코드에 보이지 않는 호출이 있다. `deref` 안에서 비싼 일을 하거나 실패할 수 있는 일을 하면 그 호출이 어디서 일어나는지 찾기 어렵다.
- **smart pointer가 아닌 타입에 구현한 `Deref`.** `Target`의 모든 method가 그 타입의 method처럼 쓰이게 된다. 검증을 거친 값을 감싼 타입이라면 감춘 것이 다시 드러난다. 표준 library 문서는 값이 `Target`처럼 투명하게 동작하고, `deref`가 싸고, 사용자가 놀라지 않을 때에만 구현하라고 한다.
