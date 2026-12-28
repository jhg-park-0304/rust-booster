Python에도 thread와 asyncio가 함께 있고, 섞어 쓰는 규칙도 비슷합니다. 다른 점은 둘입니다. **GIL**과 **검사하는 시점**입니다.

| | Python | Rust |
|---|---|---|
| I/O-bound | asyncio | async |
| CPU-bound | thread로는 빨라지지 않는다(GIL). process를 쓴다 | thread로 빨라진다 |
| async에서 blocking 코드 빼기 | `await asyncio.to_thread(f, x)` | `thread::spawn` + channel, `spawn_blocking` |
| thread에서 async 쪽으로 값 보내기 | `loop.call_soon_threadsafe(q.put_nowait, x)` | `tx.send(x)` |
| 동기 코드에서 coroutine 실행 | `asyncio.run(coro)` | `trpl::block_on(fut)` |
| 그것을 async 안에서 부르면 | `RuntimeError` | panic |
| thread 사이로 넘길 수 있는지 검사 | 없다 | 컴파일할 때 `Send`로 |

**async 안에서 runtime을 또 시작하는 실수는 두 언어가 똑같이 실행 중에 잡습니다.**

```python
import asyncio

async def fetch_port():
    await asyncio.sleep(0.01)
    return 8080

def port_blocking():
    return asyncio.run(fetch_port())

async def main():
    port_blocking()        # RuntimeError: asyncio.run() cannot be called from a running event loop

asyncio.run(main())
```

Rust에서는 같은 자리에서 `Cannot start a runtime from within a runtime`이라는 panic이 납니다. 고치는 방법도 같습니다. async 안에서는 `await fetch_port()`, `fetch_port().await`으로 기다립니다.

**thread에서 async 쪽으로 값을 보내는 방법이 다릅니다.** `asyncio.Queue`는 thread-safe하지 않습니다. 다른 thread에서 `q.put_nowait(x)`를 직접 부르면 안 되고, event loop를 거쳐야 합니다.

```python
loop = asyncio.get_running_loop()
queue = asyncio.Queue()

def worker():                                              # 다른 thread에서 돈다
    for frame in range(1, 4):
        loop.call_soon_threadsafe(queue.put_nowait, encode(frame))
    loop.call_soon_threadsafe(queue.put_nowait, None)      # 끝을 알리는 값
```

직접 불러도 Python은 막지 않습니다. 가끔 값이 늦게 도착하는 버그가 될 뿐입니다. Rust의 `trpl::channel`은 `Sender`가 `Send`이고 `send`가 보통 함수라서, thread에서 `tx.send(x)`를 그대로 부릅니다. 넘기면 안 되는 것(`Rc` 같은 것)을 넘기려 하면 컴파일되지 않습니다.

**CPU-bound 작업의 답이 다릅니다.** Python에서 `asyncio.to_thread`에 무거운 계산을 넣으면 event loop는 풀려나지만 계산은 빨라지지 않습니다. GIL 때문에 Python 코드는 한 번에 한 thread만 실행됩니다. 그래서 `ProcessPoolExecutor`로 process를 나눕니다. Rust에는 GIL이 없으므로 thread 여럿이 실제로 여러 코어에서 동시에 계산합니다. "CPU-bound면 thread"라는 Book의 규칙이 그대로 성립합니다.
