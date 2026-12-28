## 한 줄 모델

**channel은 한쪽 끝(`Sender`)에 넣은 값이 다른 쪽 끝(`Receiver`)에서 넣은 순서대로 나오는 통로다. `send`는 값의 소유권을 넘긴다. `Sender`가 하나도 남지 않으면 channel이 닫히고, 받는 쪽의 loop는 그때 끝난다.**

```rust
use std::sync::mpsc;
use std::thread;

let (tx, rx) = mpsc::channel();

thread::spawn(move || {
    tx.send(String::from("hi")).unwrap();     // tx는 이 thread의 것이다
});

let received = rx.recv().unwrap();            // 값이 올 때까지 기다린다
```

`mpsc`는 multiple producer, single consumer입니다. 보내는 쪽은 여럿일 수 있고 받는 쪽은 하나입니다.

## 보내기

| 사실 | 뜻 |
|---|---|
| `tx.send(value)`는 `value`를 move한다 | 보낸 뒤에 쓰면 `E0382`. 두 thread가 같은 값을 동시에 갖지 않는다 |
| `send`는 기다리지 않는다 | `mpsc::channel()`의 buffer는 끝이 없다. 받는 쪽이 느려도 보내는 쪽은 멈추지 않는다 |
| `send`는 `Result`를 돌려준다 | `Receiver`가 사라졌으면 `Err`. 보내려던 값이 그 안에 들어 있다 |
| `tx.clone()` | 같은 channel에 보내는 `Sender`가 하나 더 생긴다 |

## 받기

| 호출 | 값이 아직 없을 때 | channel이 닫혔고 남은 값도 없을 때 |
|---|---|---|
| `rx.recv()` | 올 때까지 **멈춘다** | `Err(RecvError)` |
| `rx.try_recv()` | 바로 `Err(Empty)` | `Err(Disconnected)` |
| `for v in rx` | 올 때까지 멈춘다 | loop가 끝난다 |

"닫혔다"는 `Sender`가 **하나도** 남지 않았다는 뜻입니다. 닫히기 전에 보낸 값은 닫힌 뒤에도 차례로 받을 수 있습니다.

## 순서

| 값들 | 받는 순서 |
|---|---|
| 한 `Sender`가 보낸 값들 | 보낸 순서 그대로 |
| 서로 다른 `Sender`가 보낸 값들 | 정해지지 않는다. 실행할 때마다 다를 수 있다 |

## 끝나지 않는 프로그램

`for v in rx`는 `Sender`가 모두 사라져야 끝납니다. 하나라도 살아 있으면 "아직 더 올 수 있다"고 보고 영원히 기다립니다.

```rust
let (tx, rx) = mpsc::channel();

for id in 0..3 {
    let tx = tx.clone();                  // thread마다 clone을 준다
    thread::spawn(move || tx.send(id).unwrap());
}
drop(tx);                                 // 원본을 버린다. 이 줄이 없으면 아래 loop가 끝나지 않는다

for v in rx {
    println!("{v}");
}
```

원본 `tx`는 아무것도 보내지 않지만 살아 있는 `Sender`입니다. **컴파일러는 이것을 잡지 않습니다.** 에러도 panic도 없이 프로그램이 멈춰 있을 뿐입니다.

## 리뷰어의 체크포인트

- **받는 loop가 있으면 `Sender`를 센다.** `Sender`는 `channel()`이 만든 원본과 `clone()`마다 하나씩이다. 그 모두가 어디서 drop되는지 확인한다. 하나라도 받는 loop보다 오래 살면 프로그램이 끝나지 않는다.
- **`recv()`로 기다리는 thread를 `join`하는 코드.** 그 thread가 기다리는 값을 누가, join **전에** 보내는지 본다. 값을 join 뒤에 보내면 둘이 서로를 기다린다.
- **`send(...).unwrap()`.** 받는 쪽이 먼저 끝나면 보내는 thread가 panic한다. 받는 쪽이 중간에 `break`하는 구조라면 보내는 쪽은 `Err`를 받고 조용히 끝나야 한다.
- **`mpsc::channel()`의 buffer에는 끝이 없다.** 보내는 쪽이 받는 쪽보다 빠르면 메모리가 계속 늘어난다. 속도를 맞춰야 하면 `mpsc::sync_channel(n)`을 쓴다. buffer가 차면 `send`가 기다린다.
- **여러 `Sender`가 보낸 값의 순서에 기대는 코드.** 순서가 필요하면 `(id, value)`처럼 값에 표시를 담아 보내고 받는 쪽에서 정리한다.
- **보낸 값은 받는 쪽의 것이다.** 보낸 뒤에도 필요한 것은 보내기 전에 꺼내 둔다.
