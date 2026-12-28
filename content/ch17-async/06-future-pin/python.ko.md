Python에도 같은 층이 있습니다. `await`할 수 있는 객체는 `__await__` method를 가진 객체이고, event loop가 그것을 조금씩 진행시킵니다.

| | Python | Rust |
|---|---|---|
| await할 수 있다는 약속 | `__await__` (generator를 돌려준다) | `Future` trait의 `poll` |
| "아직이다" | generator가 `yield`한다 | `Poll::Pending`을 돌려준다 |
| "끝났다" | generator가 `return 값` 한다 | `Poll::Ready(값)`을 돌려준다 |
| 다시 불러 달라는 부탁 | event loop가 알아서 다시 부른다 | **waker를 불러야 한다.** 부르지 않으면 다시 poll되지 않는다 |
| async iterator의 약속 | `__aiter__`, `__anext__` | `Stream` trait의 `poll_next` |
| 끝을 알리는 방법 | `raise StopAsyncIteration` | `Poll::Ready(None)` |

```python
import asyncio

class Countdown:
    def __init__(self, n):
        self.n = n

    def __await__(self):
        while self.n > 0:
            print("poll:", self.n, "left")
            self.n -= 1
            yield                      # event loop에 차례를 돌려준다
        print("poll: ready")
        return "liftoff"

async def main():
    print("before")
    print(await Countdown(2))

asyncio.run(main())
```

출력은 `before`, `poll: 2 left`, `poll: 1 left`, `poll: ready`, `liftoff`입니다. 이 lesson의 첫 문제와 같은 출력입니다. asyncio는 값 없는 `yield`를 "곧 다시 불러 달라"로 받아들이므로 따로 깨울 필요가 없습니다. Rust에서는 그 한 줄(`cx.waker().wake_by_ref()`)을 직접 적어야 합니다.

**`Pin`에 해당하는 것은 Python에 없습니다.** 필요가 없기 때문입니다.

| | Python | Rust |
|---|---|---|
| coroutine이 놓이는 곳 | 언제나 heap. 객체는 자리를 옮기지 않는다 | 기본은 stack. 값이므로 옮겨질 수 있다 |
| 서로 다른 coroutine의 타입 | 모두 `coroutine` | async block마다 다른 타입, 다른 크기 |
| 한 list에 넣기 | `[first(), second()]` 그대로 | `Vec<Pin<Box<dyn Future<Output = T>>>>` |
| 만들 때마다 할당하는가 | 그렇다 | 아니다. `Box::pin`을 쓸 때만 |

Python에서 `[first(), second()]`가 아무 일 없이 되는 이유는 coroutine이 모두 heap의 객체이고 타입이 실행 중에 확인되기 때문입니다. Rust는 future를 **크기가 정해진 보통 값**으로 만듭니다. 덕분에 future를 만드는 데 heap 할당이 없습니다. 그 대가로, 서로 다른 future를 한 collection에 넣을 때는 "heap에 올리고(`Box`), 옮기지 않겠다고 약속한다(`Pin`)"를 직접 적어야 합니다.

`Pin<Box<dyn Future>>`가 Python의 coroutine 객체와 가장 가까운 모양입니다. heap에 있고, 자리를 옮기지 않고, 구체 타입이 가려져 있습니다. Python은 그것이 기본이고, Rust는 필요할 때만 그렇게 합니다.
