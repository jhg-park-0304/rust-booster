## 한 줄 모델

**future는 `poll` method 하나를 가진 값이다. runtime이 `poll`을 부르면 future는 "끝났다(`Ready`)" 또는 "아직이다(`Pending`)"로 답한다. `.await`은 `Ready`가 나올 때까지 `poll`을 되풀이하게 하는 코드로 컴파일된다.**

```rust
pub trait Future {
    type Output;

    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}

pub enum Poll<T> {
    Ready(T),
    Pending,
}
```

## poll의 네 부분

| 부분 | 뜻 |
|---|---|
| `type Output` | 끝나면서 내놓는 값의 타입. `Iterator`의 `Item`과 같은 자리 |
| `Poll<Self::Output>` | `Ready(값)`이면 끝났다. `Pending`이면 나중에 다시 물어야 한다 |
| `cx: &mut Context<'_>` | "다시 물어볼 만해지면 알려 주겠다"는 연락 통로. `cx.waker()`에 들어 있다 |
| `self: Pin<&mut Self>` | 이 future가 메모리에서 옮겨지지 않는다는 보장 아래에서만 poll할 수 있다 |

## Pending은 약속이다

runtime은 `Pending`을 받은 future를 계속 찔러 보지 않습니다. **waker가 불릴 때까지 다시 poll하지 않습니다.** 그래서 `Pending`을 돌려주는 future는 "준비되면 깨우겠다"는 준비를 해 두어야 합니다. `trpl::sleep`은 timer에, `rx.recv()`는 channel에 waker를 맡겨 둡니다.

`Future`를 직접 구현할 일은 드뭅니다. `async`가 대신 만들어 줍니다. 그래도 이 구조를 알면 "왜 `.await`에서만 차례가 넘어가는가"(17.3)가 설명됩니다. `.await`은 안쪽 future가 `Pending`을 내면 바깥 future도 `Pending`을 내며 돌아가는 자리입니다.

## async block마다 타입이 다르다

컴파일러는 async block 하나, async fn 하나마다 **이름 없는 타입 하나**를 만듭니다. `.await` 사이의 상태를 담는 상태 기계입니다.

| 코드 | 타입 | `Vec`에 함께 넣기 |
|---|---|---|
| `async { .. }` 둘 | 서로 다르다. `Output`이 같아도 | `E0308` |
| `fetch(1)`, `fetch(2)` (같은 async fn) | 같다 | 된다 |
| `Box::pin(a)`, `Box::pin(b)` | `Pin<Box<dyn Future<Output = T>>>`로 맞출 수 있다 | 된다 |

서로 다른 future를 한 타입으로 다루는 방법이 trait object(`dyn Future`, 18장)이고, 거기서 `Pin`이 등장합니다.

## Pin과 Unpin

async block의 상태 기계는 **자기 안의 다른 필드를 가리키는 참조**를 가질 수 있습니다. `.await`을 건너서 살아 있는 지역 변수와 그 변수의 참조가 함께 저장되기 때문입니다. 그런 값을 메모리의 다른 자리로 옮기면 참조가 옛 주소를 가리킵니다.

| 이름 | 종류 | 뜻 |
|---|---|---|
| `Pin<P>` | pointer(`&mut T`, `Box<T>`)를 감싸는 타입 | 가리키는 값이 **더는 옮겨지지 않는다** |
| `Unpin` | marker trait. `Send`처럼 자동으로 구현된다 | 이 타입은 옮겨도 안전하다. `Pin` 안에서도 자유롭다 |

대부분의 타입은 `Unpin`입니다. `Unpin`이 아닌 것이 특별한 경우이고, async block이 만든 future가 그 대표입니다.

| 고정하는 방법 | 값이 놓이는 곳 | 맞는 자리 |
|---|---|---|
| 그냥 `.await` | 컴파일러가 알아서 한다 | 거의 모든 경우 |
| `pin!(fut)` | 지금 scope의 stack | 이 함수 안에서만 쓸 때 |
| `Box::pin(fut)` | heap | 함수에서 돌려주거나 collection에 넣을 때 |

```rust
let jobs: Vec<Pin<Box<dyn Future<Output = ()>>>> =
    vec![Box::pin(build), Box::pin(lint), Box::pin(docs)];
trpl::join_all(jobs).await;
```

## 에러로 만나는 모습

```text
error[E0277]: `dyn Future<Output = String>` cannot be unpinned
   = note: consider using the `pin!` macro
           consider using `Box::pin` if you need to access the pinned value outside of the current scope
```

`Box<dyn Future>`는 그 안의 future가 `Unpin`일 때만 future로 쓸 수 있습니다. `Box::new`를 `Box::pin`으로, 타입을 `Pin<Box<dyn Future<..>>>`로 바꿉니다.

## Stream trait

```rust
trait Stream {
    type Item;

    fn poll_next(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<Self::Item>>;
}
```

| method | 돌려주는 것 | 뜻 |
|---|---|---|
| `Iterator::next` | `Option<Item>` | 값이 있거나, 끝났다 |
| `Future::poll` | `Poll<Output>` | 끝났거나, 아직이다 |
| `Stream::poll_next` | `Poll<Option<Item>>` | 값이 있거나, 끝났거나, 아직이다 |

`Stream`만 구현하면 `next`, `filter`, `map`은 `StreamExt`가 얹어 줍니다.

## 리뷰어의 체크포인트

- **직접 구현한 `poll`이 `Pending`을 돌려주는 모든 길.** 그 길마다 waker를 어딘가에 맡기는가. 하나라도 빠지면 그 future는 깨어나지 않는다.
- **`cannot be unpinned`.** `pin!`이나 `Box::pin`이 빠졌다. note가 둘 중 어느 것인지 알려 준다.
- **`Pin<Box<dyn Future<..>>>`를 돌려주는 함수.** 정말 필요한지 본다. `async fn`으로 쓰고 안에서 `.await`하면 `Box`도 `Pin`도 필요 없는 경우가 많다. `Box::pin`은 부를 때마다 heap에 할당한다.
- **`Vec`에 넣는 future가 같은 함수에서 나왔는가.** 그렇다면 `Box`가 필요 없다.
- **앱 코드 곳곳의 `Pin`.** `Pin`은 주로 library와 runtime의 도구다. 더 단순한 모양이 없는지 묻는다.
