## 한 줄 모델

**server의 구조를 고르는 것은 "느린 요청이 왔을 때 누가 기다리는가"와 "동시에 몇 개까지 하는지를 누가 정하는가"를 고르는 일이다.**

```rust
// 하나씩: 앞 요청이 끝나야 다음을 받는다
for stream in listener.incoming() {
    handle_connection(stream.unwrap());
}

// 요청마다 thread: 서로 기다리지 않는다. 몇 개가 될지는 방문자가 정한다
for stream in listener.incoming() {
    let stream = stream.unwrap();
    thread::spawn(|| handle_connection(stream));
}

// pool: 서로 기다리지 않는다. 다만 최대 4개까지. 넘치면 줄을 선다
let pool = ThreadPool::new(4);
for stream in listener.incoming() {
    let stream = stream.unwrap();
    pool.execute(|| handle_connection(stream));
}
```

세 코드의 `for` loop는 거의 같습니다. 바뀐 것은 한 줄이고, 그 한 줄이 server의 성질을 정합니다. 세 번째의 `ThreadPool`은 아직 없습니다. 다음 단원부터 만듭니다.

## 세 구조를 나란히

| | 하나씩 | 요청마다 thread | thread pool (N) |
|---|---|---|---|
| 느린 요청 하나가 오면 | 모두 기다린다 | 아무도 기다리지 않는다 | N-1개의 자리가 남는다 |
| 느린 요청이 아주 많으면 | 모두 기다린다 | thread가 끝없이 늘어난다 | N개가 돌고 나머지는 기다린다 |
| 동시에 도는 수를 정하는 쪽 | 우리 | **방문자** | 우리 |
| 요청 하나가 panic하면 | server가 끝난다 | 그 요청만 실패한다 | 만들기에 달렸다. 잡지 않으면 자리가 하나 준다 |
| 코드의 양 | 가장 적다 | 한 줄 더 | pool을 만들거나 가져온다 |

이 밖에 17장의 async가 있습니다. thread 몇 개로 수천 개의 연결을 다루고, **기다리는 시간이 대부분인 일**에 맞습니다. 실무의 Rust 웹 server는 대부분 async입니다. thread pool은 거기에서도 CPU를 오래 쓰는 일을 맡기는 자리로 남아 있습니다(`spawn_blocking`).

## 기다리게 하는 것과 거절하는 것

동시에 도는 수에 한도를 두면 **넘친 요청이 어디에 있는가**라는 질문이 생깁니다.

| 어디 | 누가 관리하는가 |
|---|---|
| 아직 `accept`하지 않은 연결 | 운영체제의 대기열. 한도가 있다 |
| `accept`했지만 차례를 기다리는 일 | 우리 프로그램의 queue. **한도를 두지 않으면 메모리가 한도다** |

줄이 너무 길면 기다리게 하는 것보다 `503`으로 바로 거절하는 편이 나을 때가 있습니다. 10초 뒤에 올 답을 기다리는 방문자는 이미 떠났을 수 있습니다.

## thread에 넘기는 것

`thread::spawn`의 조건은 16장에서 본 그대로입니다.

| 조건 | 이 자리에서의 뜻 |
|---|---|
| `FnOnce` | 요청 하나는 한 번 처리한다. `stream`을 안에서 소비해도 된다 |
| `Send` | `TcpStream`은 `Send`이다. 넘길 수 있다 |
| `'static` | loop의 한 회전보다 thread가 오래 산다. 빌리지 말고 가져가야 한다 |

closure의 본문이 `stream`을 **값으로** 쓰면 `move`가 없어도 가져갑니다. 빌리기만 하면 `E0373`입니다.

## 리뷰어의 체크포인트

- **밖에서 온 것의 수만큼 thread를 만드는가.** 연결, 메시지, 파일 목록이 그 수라면 한도가 필요하다.
- **한 요청이 다른 요청을 기다리게 하는 곳이 있는가.** 처리 loop, 하나뿐인 lock, 하나뿐인 worker를 본다.
- **넘친 일은 어디에 쌓이는가.** 그 자리에 한도가 있는가. 한도를 넘으면 방문자는 무엇을 받는가.
- **기다리는 일과 계산하는 일 중 어느 쪽인가.** 기다리는 일은 수를 늘려도 되지만, 계산하는 일은 CPU core보다 많이 돌려도 빨라지지 않는다.
- **기다림에 끝이 있는가.** thread를 늘려도, 끝나지 않는 요청 N개면 pool 전체가 멈춘다. timeout이 필요하다.
