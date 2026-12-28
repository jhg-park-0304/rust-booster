`asyncio`의 두 도구와 그대로 짝이 맞습니다.

| | Python | Rust |
|---|---|---|
| 지금 task 안에서 함께 진행 | `await asyncio.gather(a(), b())` | `trpl::join(a(), b()).await` |
| 새 task로 떼어 내기 | `asyncio.create_task(a())` | `trpl::spawn_task(a())` |
| task 기다리기 | `await task` | `handle.await` |
| 바깥이 끝날 때 남은 task | `asyncio.run`이 취소한다 | runtime이 버린다 |
| task 안에서 실패 | `await task`에서 예외가 다시 던져진다 | `handle.await`이 `Err(JoinError)`를 돌려준다 |
| 도는 thread | event loop의 thread 하나 | runtime의 thread 여러 개 중 하나 |

**차례로 기다리기와 함께 기다리기.**

```python
import asyncio, time

async def fetch_price(item):
    await asyncio.sleep(0.2)
    return len(item) * 100

async def main():
    started = time.monotonic()
    a = await fetch_price("pen")
    b = await fetch_price("notebook")
    print(round(time.monotonic() - started, 1))      # 0.4

    started = time.monotonic()
    a, b = await asyncio.gather(fetch_price("pen"), fetch_price("notebook"))
    print(round(time.monotonic() - started, 1))      # 0.2

asyncio.run(main())
```

Rust에서도 숫자가 같습니다. `.await`을 연달아 쓰면 0.4초, `join`이면 0.2초입니다.

**다른 점은 thread입니다.** `asyncio`의 task는 모두 한 thread에서 돕니다. 그래서 task 사이에 값을 나눠 쓸 때 lock을 거의 생각하지 않습니다. tokio의 기본 runtime은 `spawn_task`한 task를 다른 thread에서 돌릴 수 있습니다. 그 결과가 둘입니다.

- `spawn_task`에 넘기는 future는 `'static`이고 `Send`여야 합니다. 지역 변수를 빌린 채로는 넘길 수 없고, `Rc`를 쥔 채로도 넘길 수 없습니다(17.6).
- 서로 다른 task가 찍는 출력의 순서는 정해지지 않습니다.

`join`에는 이런 제약이 없습니다. 지금 task 안에서 도는 것이므로 지역 변수를 빌릴 수 있고, 진행 순서도 실행할 때마다 같습니다. Python의 `gather`에 가장 가까운 것이 `join`입니다.

**실패가 전해지는 방식도 조금 다릅니다.** Python의 `gather` 안에서 예외가 나면 `await gather(...)`에서 그 예외가 나옵니다. Rust의 `join` 안에서 panic이 나면 지금 task 전체가 panic합니다. 보통은 panic이 아니라 `Result`를 돌려주게 하고, `join`이 돌려준 tuple에서 각각의 `Result`를 봅니다.
