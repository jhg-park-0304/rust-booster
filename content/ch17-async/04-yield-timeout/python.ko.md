이 lesson의 모델은 asyncio와 **같습니다.** asyncio도 `await`에서만 다른 coroutine으로 넘어가고, `await` 없이 도는 코드는 event loop 전체를 세웁니다.

| | Python asyncio | Rust (`trpl`, tokio) |
|---|---|---|
| 차례가 넘어가는 자리 | `await` | `.await` |
| 모두를 세우는 코드 | `time.sleep(1)`, 긴 계산, `requests.get(..)` | `thread::sleep(..)`, 긴 계산, `std::fs`, `std::net` |
| 기다리지 않고 차례만 넘기기 | `await asyncio.sleep(0)` | `trpl::yield_now().await` |
| 시간 제한 | `await asyncio.wait_for(coro, timeout=2)`, `async with asyncio.timeout(2):` | `tokio::time::timeout(d, fut).await`. 이 lesson에서는 직접 만든다 |
| 시간이 넘으면 | `TimeoutError` 예외 | `Err(..)` 값 |
| blocking 코드를 밖으로 빼기 | `await asyncio.to_thread(f)` | 별도의 thread (17.6) |

```python
import asyncio, time

async def a():
    print("a started")
    time.sleep(0.03)               # event loop 전체가 멈춘다
    await asyncio.sleep(0)         # 여기서 차례를 넘긴다
    print("a finished")

async def b():
    print("b started")
    time.sleep(0.02)
    print("b finished")

async def main():
    await asyncio.gather(a(), b())

asyncio.run(main())
```

출력은 `a started`, `b started`, `b finished`, `a finished` 순서입니다. `await asyncio.sleep(0)` 줄을 지우면 `a`가 다 끝난 뒤에야 `b`가 시작합니다. 이 lesson의 Rust 코드와 같은 모양입니다.

**timeout이 듣지 않는 경우도 같습니다.**

```python
async def late():
    time.sleep(0.3)                # await가 없다
    return "late"

result = await asyncio.wait_for(late(), timeout=0.1)     # 0.3초 뒤에 "late". 예외가 나지 않는다
```

**다른 점은 시간이 넘었을 때 진 쪽이 끝나는 방식입니다.**

| | Python | Rust |
|---|---|---|
| 진 쪽에 일어나는 일 | 기다리던 `await` 자리에서 `CancelledError`가 **던져진다** | 기다리던 `.await` 자리에서 future가 **drop된다** |
| 진 쪽이 알아챌 수 있는가 | 있다. `try`/`except`/`finally`로 잡는다. 잡고 무시할 수도 있다 | 코드가 더 실행되지 않는다. 지역 변수의 `Drop`만 실행된다 |
| 정리 코드를 두는 곳 | `finally:` | `Drop` 구현 |

Python의 coroutine은 취소를 예외로 **통보받고**, Rust의 future는 통보 없이 **버려집니다.** Rust에서는 "취소되었을 때 실행할 코드"를 `.await` 뒤에 적을 방법이 없습니다. 정리가 필요하면 그 일을 맡은 값의 `Drop`에 둡니다.

또 하나. asyncio의 event loop는 thread 하나입니다. tokio의 runtime은 thread 여러 개로 task를 돌립니다. 그래도 **한 task 안에서** `join`이나 `select`로 묶인 future들은 한 번에 하나만 실행되므로, 그 안에서 blocking 코드가 돌면 묶인 것이 모두 섭니다.
