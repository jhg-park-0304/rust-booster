## 한 줄 모델

**stream은 async 판 iterator다. 다음 값을 달라고 하면 `Option`을 바로 주지 않고 "`Option`을 줄 future"를 준다. 그래서 `next()` 뒤에 `.await`이 붙는다.**

```rust
use trpl::StreamExt;

let mut stream = trpl::stream_from_iter([1, 2, 3]);

while let Some(value) = stream.next().await {     // 다음 값이 올 때까지 기다린다
    println!("{value}");
}
```

## Iterator와 나란히

| | `Iterator` (13.2) | `Stream` |
|---|---|---|
| 다음 값 | `iter.next()` | `stream.next().await` |
| 돌려주는 것 | `Option<T>` | `Option<T>` |
| 값과 값 사이 | 기다림이 없다 | 기다릴 수 있다. 그동안 다른 future가 돈다 |
| 끝까지 돌기 | `for x in iter` | `while let Some(x) = stream.next().await` |
| adapter | `map`, `filter`, `take` ... | 같은 이름이 `StreamExt`에 있다 |
| 모으기 | `.collect()` | `.collect().await` |
| 게으른가 | 그렇다 | 그렇다. `next`를 부를 때만 일한다 |
| 표준 라이브러리 | 들어 있다 | 아직 없다. `futures`, `tokio_stream` 같은 crate가 정의한다 |

17.2의 `rx.recv().await`이 이미 stream과 같은 모양이었습니다. 시간에 걸쳐 값이 하나씩 오고, 더 올 것이 없으면 `None`입니다.

## stream을 만드는 곳

| 만드는 방법 | 값이 오는 곳 | 끝나는 때 |
|---|---|---|
| `trpl::stream_from_iter(iter)` | iterator | iterator가 끝날 때 |
| `ReceiverStream::new(rx)` | channel | 모든 `Sender`가 drop될 때 |
| `IntervalStream::new(trpl::interval(d))` | timer. `d`마다 한 번 | **끝나지 않는다** |

실제 프로젝트에서는 network로 들어오는 chunk, WebSocket 메시지, 파일의 줄, 사용자 입력 이벤트가 stream으로 옵니다.

## StreamExt가 scope에 있어야 한다

```text
error[E0599]: no method named `next` found for struct `tokio_stream::iter::Iter<I>` in the current scope
  = help: items from traits can only be used if the trait is in scope
```

| trait | 가진 것 |
|---|---|
| `Stream` | 낮은 수준의 method 하나(`poll_next`). 17.5에서 본다 |
| `StreamExt` | `next`, `map`, `filter`, `take`, `collect` ... 사람이 쓰는 method 전부 |

`next`는 `Stream`이 아니라 `StreamExt`의 method입니다. trait의 method는 그 trait이 scope에 있어야 부를 수 있으므로(10.2) `use trpl::StreamExt;`가 필요합니다. 이름 끝의 `Ext`는 extension의 줄임이고, 한 trait 위에 편의 method를 얹는 trait에 붙이는 관례입니다.

## for는 쓸 수 없다

```rust
for value in stream { ... }       // E0277: `...` is not an iterator
```

`for`는 `Iterator`만 돕니다. Rust에는 `async for`가 없습니다. stream은 `while let Some(x) = stream.next().await`로 돕니다. `next`가 `&mut self`를 받으므로 stream 변수는 `let mut`이어야 합니다.

## 리뷰어의 체크포인트

- **`next`가 없다는 `E0599`.** stream 타입이 틀린 것이 아니라 `use ...::StreamExt;`가 빠진 것이다.
- **`stream.next()`에 `.await`이 있는가.** 없으면 `Some(..)` pattern과 맞지 않아 `E0308`이다.
- **이 stream은 끝나는가.** interval, 닫히지 않는 channel, 열려 있는 연결은 끝나지 않는다. `while let`이 그 뒤의 코드를 영원히 막는다. `take(n)`이나 timeout이 있는지 본다.
- **`collect().await`.** 끝나지 않는 stream에서는 돌아오지 않고, 큰 stream에서는 전부를 메모리에 올린다. 하나씩 처리하려고 stream을 쓴 것이라면 모으지 않는다.
- **adapter는 게으르다.** `filter`와 `map`을 붙이기만 한 stream은 아무 일도 하지 않는다. 누군가 `next().await`을 해야 한다.
