`asyncio.Queue`가 같은 자리에 있습니다. 가장 큰 차이는 **"끝났다"를 알리는 방법**입니다.

| | Python `asyncio.Queue` | Rust `trpl::channel` |
|---|---|---|
| 양쪽 끝 | queue 객체 하나를 양쪽이 함께 쓴다 | `Sender`와 `Receiver`로 나뉜다 |
| 보내기 | `await q.put(x)`, 또는 `q.put_nowait(x)` | `tx.send(x)` |
| 받기 | `await q.get()` | `rx.recv().await` |
| 더 올 것이 없음을 아는 방법 | 약속한 값(`None` 등)을 넣는다 | 모든 `Sender`가 사라지면 `recv`가 `None`을 돌려준다 |
| 크기 제한 | `Queue(maxsize=n)`이면 `put`이 기다린다 | tokio의 `mpsc::channel(n)`이면 `send().await`이 기다린다 |

**끝을 알리는 값.** Python에서는 보내는 쪽이 끝을 직접 알립니다.

```python
import asyncio

async def producer(q):
    for word in ["one", "two", "three"]:
        await q.put(word)
    await q.put(None)              # 끝을 알리는 약속된 값

async def consumer(q):
    while (word := await q.get()) is not None:
        print("received", word)

async def main():
    q = asyncio.Queue()
    await asyncio.gather(producer(q), consumer(q))

asyncio.run(main())
```

`q.put(None)`을 빠뜨리면 `consumer`는 `q.get()`에서 영원히 기다립니다. Python 3.12까지의 `asyncio.Queue`에는 "닫는다"는 동작이 없습니다.

Rust에서는 끝을 알리는 것이 **소유권**입니다. 보내는 쪽이 모두 사라지면 channel이 닫히고, 받는 loop가 저절로 끝납니다. 값을 약속할 필요가 없고, 그 값을 실수로 데이터로 처리할 일도 없습니다.

그래서 틀리는 모양이 다릅니다.

| | 끝나지 않는 프로그램을 만드는 실수 |
|---|---|
| Python | 끝을 알리는 값을 넣지 않았다. 보내는 쪽이 여럿인데 한 번만 넣었다 |
| Rust | `Sender` 하나가 어딘가에 살아 있다. `async`에 `move`를 붙이지 않았다 |

두 언어 모두 **한 coroutine, 한 async block 안의 코드는 순서대로** 실행된다는 점은 같습니다. 한 함수 안에서 다 넣은 뒤에 꺼내면 넣는 동안에는 아무것도 꺼내지지 않습니다. 함께 진행시키려면 Python에서는 `gather`나 `create_task`, Rust에서는 `join`이나 `spawn_task`로 나눕니다.
