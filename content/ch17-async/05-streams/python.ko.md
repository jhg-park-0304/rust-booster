Python의 async iterator, 그중에서도 **async generator**가 같은 자리에 있습니다.

| | Python | Rust |
|---|---|---|
| 동기 판 | iterator. `for x in it` | `Iterator`. `for x in iter` |
| async 판 | async iterator. `async for x in ait` | `Stream`. `while let Some(x) = s.next().await` |
| 다음 값 하나 | `await anext(ait)` | `s.next().await` |
| 끝을 알리는 방법 | `StopAsyncIteration` 예외 | `None` |
| 직접 만들기 | `async def` 안에서 `yield` | 아직 문법이 없다. iterator나 channel에서 만든다 |
| 걸러서 모으기 | `[v async for v in ait if v > 8]` | `s.filter(..).collect::<Vec<_>>().await` |
| 언어에 들어 있는가 | 그렇다 | `Stream`은 아직 표준 라이브러리 밖이다 |

```python
import asyncio

async def doubled(values):
    for n in values:
        print("check", n)
        await asyncio.sleep(0)
        yield n * 2

async def main():
    stream = doubled([1, 2, 3])
    print("built")
    async for value in stream:
        print("value", value)

asyncio.run(main())
```

출력은 `built`, `check 1`, `value 2`, `check 2`, `value 4`, `check 3`, `value 6`입니다. async generator도 게으릅니다. `doubled(..)`를 부른 줄에서는 아무것도 실행되지 않습니다. Rust의 stream도 같습니다.

**가장 큰 차이는 문법입니다.** Python에는 `async for`가 있고 Rust에는 없습니다.

| 틀린 코드 | Python | Rust |
|---|---|---|
| async 판을 보통 `for`로 돈다 | 실행 중 `TypeError: 'async_generator' object is not iterable` | 컴파일 에러 `E0277` |

Rust에서는 `for` 대신 `while let Some(x) = s.next().await`을 손으로 적습니다. `async for`가 해 주던 일을 풀어 쓴 모양입니다. "다음 값을 요청한다, 기다린다, 끝이면 나간다."

**끝을 알리는 방식도 다릅니다.** Python의 `anext`는 끝에서 `StopAsyncIteration`을 던지고 `async for`가 그것을 잡아 줍니다. Rust의 `next().await`은 `None`을 돌려주고, `while let`이 pattern으로 그것을 거릅니다. Rust 쪽에는 숨은 예외가 없습니다.

**method를 쓰려면 import가 필요하다는 점**은 Python에 없는 일입니다. Python의 객체는 method를 스스로 들고 다닙니다. Rust에서 `next`, `map`, `filter`는 `StreamExt`라는 trait이 stream에 얹어 주는 method이므로, 그 trait을 `use`해야 보입니다.
