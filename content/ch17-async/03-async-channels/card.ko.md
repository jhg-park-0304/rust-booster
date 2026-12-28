## 한 줄 모델

**async channel은 16.2의 channel과 같은 규칙으로 닫힌다. `Sender`가 모두 사라져야 `recv`가 `None`을 돌려준다. 달라진 것은 기다리는 방식이다. `rx.recv().await`은 thread가 아니라 지금 future를 멈춘다. 그리고 한 async block 안의 코드는 적힌 순서대로만 실행된다.**

```rust
let (tx, mut rx) = trpl::channel();

let sender = async move {                         // move: tx를 가져간다
    tx.send("hello").unwrap();
};                                                // block이 끝나면 tx가 drop된다
let receiver = async {
    while let Some(text) = rx.recv().await {      // Sender가 남아 있는 동안 기다린다
        println!("{text}");
    }
};
trpl::join(sender, receiver).await;
```

## 16.2와 나란히

| | `std::sync::mpsc` (16.2) | `trpl::channel` (17.2) |
|---|---|---|
| 만들기 | `let (tx, rx) = mpsc::channel();` | `let (tx, mut rx) = trpl::channel();` |
| 보내기 | `tx.send(v)`. `Result`를 돌려준다 | 같다. `.await`이 없다 |
| 받기 | `rx.recv()`. **thread를 멈춘다.** `Result` | `rx.recv().await`. **future를 멈춘다.** `Option` |
| 끝까지 받기 | `for v in rx` | `while let Some(v) = rx.recv().await` |
| 닫히는 때 | 모든 `Sender`가 drop되었을 때 | 같다 |
| 받는 쪽이 사라진 뒤의 `send` | `Err` | `Err` |

## 한 block 안은 적힌 순서대로

```rust
for word in words {
    tx.send(word).unwrap();
    trpl::sleep(Duration::from_millis(100)).await;
}
while let Some(word) = rx.recv().await { ... }       // 위의 loop가 다 끝난 뒤에야 시작한다
```

async는 코드를 동시에 실행해 주는 장치가 아닙니다. 한 async block은 위에서 아래로 실행되고, `.await`에서는 **그 block 전체가** 멈춥니다. 보내기와 받기를 함께 진행시키려면 **서로 다른 future**로 나누고 `join`이나 `spawn_task`로 함께 돌려야 합니다.

## Sender가 사라지는 때

| 보내는 block | `tx`는 | `tx`가 drop되는 때 |
|---|---|---|
| `async { tx.send(..) }` | 빌린다 | `tx`를 가진 바깥 block이 끝날 때 |
| `async move { tx.send(..) }` | 가져간다 | 그 block이 끝날 때 |

`move`가 없으면 고리가 생깁니다. 받는 loop는 `tx`가 사라져야 끝나고, `tx`는 바깥 block이 끝나야 사라지고, 바깥 block은 `join`이 끝나야 끝나고, `join`은 받는 loop가 끝나야 끝납니다. 컴파일러는 이것을 잡지 못합니다. 프로그램이 끝나지 않을 뿐입니다.

`tx.clone()`으로 보내는 쪽을 늘렸다면 **원본과 clone이 모두** 사라져야 닫힙니다.

## trpl::channel의 정체

`trpl::channel()`은 tokio의 `mpsc::unbounded_channel()`입니다. 담을 수 있는 메시지 수에 한계가 없어서 `send`가 기다릴 일이 없고, 그래서 async가 아닙니다.

실제 프로젝트에서는 `tokio::sync::mpsc::channel(100)`처럼 **크기가 정해진** channel을 더 자주 봅니다. 가득 차면 `tx.send(v).await`이 자리가 날 때까지 기다립니다. 받는 쪽이 느릴 때 보내는 쪽이 저절로 느려지는 것이고, 이것을 backpressure라고 합니다.

## 리뷰어의 체크포인트

- **받는 loop를 끝내는 것이 무엇인가.** `Sender`를 센다: 원본 하나, `clone()`마다 하나. 각각이 어디서 drop되는지 확인한다. 하나라도 바깥에 남아 있으면 loop는 끝나지 않는다.
- **보내는 block에 `move`가 있는가.** 없으면 그 block은 `tx`를 빌릴 뿐이고, block이 끝나도 `tx`는 살아 있다.
- **`clone()`이 `async move`보다 앞에 있는가.** `tx`를 가져가는 block을 먼저 만들면 그 뒤의 `tx.clone()`은 `E0382`다.
- **한 block 안에서 다 보낸 뒤에 받는 코드.** 보내는 동안 받는 쪽은 돌지 않는다. 메시지는 queue에 쌓였다가 한꺼번에 나온다.
- **`send(..).unwrap()`.** 받는 쪽이 먼저 끝나면 panic한다. 받는 쪽이 일찍 그만둘 수 있는 구조라면 `Err`를 "그만 보내라"는 신호로 다룬다.
- **unbounded channel에 계속 보내는 코드.** 받는 쪽이 느리면 queue가 끝없이 자란다. 메모리가 문제 될 수 있는 자리는 크기가 정해진 channel을 쓴다.
