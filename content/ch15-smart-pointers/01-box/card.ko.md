## 한 줄 모델

**`Box<T>`는 값 하나를 heap에 두고 그 주소를 가진 owner다. 크기는 언제나 pointer 하나이고, `Box`가 사라지면 heap의 값도 함께 사라진다.**

```rust
let b = Box::new(5);   // 5는 heap에, b(주소)는 stack에
println!("{b}");       // 값처럼 쓴다
```

reference와 모양은 비슷하지만 역할이 다릅니다.

| | `&T` | `Box<T>` |
|---|---|---|
| 값을 소유하는가 | 아니다. 빌린다 | 소유한다 |
| `let b = a;` | 복사된다. `a`도 계속 쓸 수 있다 | 옮겨진다. `a`는 쓸 수 없다 |
| 크기 | pointer 하나 | pointer 하나 |
| scope가 끝나면 | 아무 일도 없다 | heap의 값을 해제한다 |

## smart pointer

pointer처럼 동작하면서 그 이상의 데이터나 기능을 가진 타입을 smart pointer라고 부릅니다. reference는 값을 빌리기만 하지만, smart pointer는 대개 가리키는 값을 **소유합니다.** 이미 써 온 `String`과 `Vec<T>`도 smart pointer입니다. heap의 데이터를 소유하고, 길이와 용량 같은 정보를 함께 갖고 있습니다.

smart pointer는 보통 struct이고 두 trait을 구현합니다.

| trait | 하는 일 | 단원 |
|---|---|---|
| `Deref` | `*`와 `.`이 안쪽 값에 닿게 한다 | 15.2 |
| `Drop` | 값이 scope를 벗어날 때 실행할 코드를 정한다 | 15.3 |

이 장에서 다루는 것은 넷입니다.

| 타입 | 한 문장 | 단원 |
|---|---|---|
| `Box<T>` | heap에 둔 값의 owner 하나 | 15.1 |
| `Rc<T>` | 값 하나에 owner 여럿 | 15.4 |
| `RefCell<T>` | borrow 규칙을 실행 중에 검사한다 | 15.5 |
| `Weak<T>` | 소유하지 않는 참조 | 15.6 |

## Box를 쓰는 경우

`Box`는 heap에 둔다는 것 말고는 하는 일이 없습니다. 쓰는 경우는 셋입니다.

| 경우 | 왜 `Box`인가 |
|---|---|
| 컴파일할 때 크기를 알 수 없는 타입을, 크기가 정해져야 하는 자리에 쓴다 | `Box`의 크기는 안쪽 타입과 무관하게 pointer 하나다 |
| 큰 값의 ownership을 옮기는데 복사는 피하고 싶다 | 옮겨지는 것은 pointer뿐이다 |
| 특정 trait을 구현한 값이면 무엇이든 소유하고 싶다 | trait object. 18장에서 다룬다 |

## recursive type

자기 자신을 안에 담는 타입은 크기를 계산할 수 없습니다.

```rust
enum List {
    Cons(i32, List),   // E0072: recursive type `List` has infinite size
    Nil,
}
```

`List`의 크기는 `i32` 더하기 `List`의 크기이고, 그 `List`의 크기는 다시 `i32` 더하기 `List`의 크기입니다. 끝이 없습니다. rustc는 "insert some indirection"이라고 제안합니다. 값을 직접 담지 말고 **값이 있는 곳의 주소**를 담으라는 뜻입니다.

```rust
enum List {
    Cons(i32, Box<List>),   // i32 하나와 pointer 하나
    Nil,
}
```

| | `Cons`가 담는 것 | 크기 |
|---|---|---|
| `Cons(i32, List)` | 숫자와, 나머지 list 전체 | 계산할 수 없다 |
| `Cons(i32, Box<List>)` | 숫자와, 나머지 list의 주소 | 정해져 있다 |

tree도 같습니다. 자식을 직접 담으면 `E0072`이고, `Option<Box<Node>>`로 담습니다.

`Vec<T>`도 원소를 heap에 두므로 간접 참조가 됩니다. `children: Vec<Node>`는 `Box` 없이 컴파일됩니다.

## 리뷰어의 체크포인트

- **필요 없는 `Box`.** `Box<i32>`, `Box<String>`, `Vec<Box<T>>`처럼 크기가 이미 정해진 값을 감싼 `Box`는 heap 할당을 한 번 더 할 뿐이다. 위의 세 경우에 해당하는지 본다.
- **`Box`는 owner다.** 대입하거나 함수에 넘기면 옮겨진다. `&T`처럼 여러 곳에서 동시에 들고 있을 수 없다. 그것이 필요하면 `Rc<T>`다(15.4).
- **`E0072`를 `&`로 고친 코드.** reference로도 간접 참조가 되지만 lifetime이 타입 전체에 퍼지고, 자료 구조가 자기 데이터를 소유하지 못한다. 자료 구조가 값을 소유해야 하면 `Box`다.
- **`Box<Option<T>>`와 `Option<Box<T>>`.** 앞의 것은 `None`일 때도 heap을 할당한다. 뒤의 것은 `None`이면 할당이 없다.
