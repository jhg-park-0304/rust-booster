`asyncio`를 써 봤다면 낯익은 모양입니다. 이름이 거의 그대로 대응합니다.

| | Python | Rust |
|---|---|---|
| async 함수를 부르면 | coroutine 객체가 나온다. 본문은 실행되지 않는다 | future가 나온다. 본문은 실행되지 않는다 |
| 기다리기 | `await coro` (앞에 쓴다) | `fut.await` (뒤에 쓴다) |
| 맨 바깥에서 실행 | `asyncio.run(main())` | `trpl::block_on(...)`, 또는 `#[tokio::main]` |
| runtime | 표준 라이브러리의 event loop | 없다. crate로 고른다(tokio가 가장 흔하다) |
| `await`하지 않고 버리면 | 실행할 때 `RuntimeWarning` | 컴파일할 때 경고 |
| sync 함수 안의 `await` | `SyntaxError` | `E0728` |

**둘 다 게으릅니다.**

```python
import asyncio

async def greet(name):
    print("greeting", name)
    return f"hello, {name}"

async def main():
    coro = greet("ferris")
    print("made the coroutine")
    print(await coro)

asyncio.run(main())
# made the coroutine
# greeting ferris
# hello, ferris
```

같은 모양의 Rust 코드도 같은 순서로 출력합니다. 이 lesson의 warm-up이 그 코드입니다.

**`await`을 빠뜨렸을 때.** Python은 실행 중에 알려 줍니다.

```python
greet("nobody")      # RuntimeWarning: coroutine 'greet' was never awaited
```

Rust는 두 갈래입니다. 값을 쓰는 자리라면 타입이 맞지 않아 컴파일되지 않습니다(`expected u32, found future`). 값을 쓰지 않는 자리라면 컴파일할 때 경고가 나옵니다. 어느 쪽이든 Python보다 일찍 알게 됩니다.

**가장 큰 차이는 runtime입니다.** Python의 event loop는 thread 하나에서 돕니다. tokio의 기본 runtime은 thread 여러 개로 task를 돌립니다. 그래서 Rust에서는 async 코드에도 16장의 `Send`가 다시 등장합니다(17.6). `asyncio.create_task`에 해당하는 것은 `trpl::spawn_task`이고, 17.2에서 다룹니다.
