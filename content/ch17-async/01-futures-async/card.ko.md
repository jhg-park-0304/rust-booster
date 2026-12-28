## 한 줄 모델

**`async fn`을 부르면 본문이 실행되지 않고 future가 만들어진다. future는 `.await`될 때 실행된다. `.await`은 async 코드 안에서만 쓸 수 있고, 맨 바깥의 future를 실행하는 것은 runtime이다.**

```rust
async fn greet(name: &str) -> String {      // 부르면 future를 돌려준다
    format!("hello, {name}")
}

fn main() {
    trpl::block_on(async {                  // runtime을 만들고, 이 future가 끝날 때까지 실행한다
        let fut = greet("ferris");          // 아직 아무것도 실행되지 않았다
        let text = fut.await;               // 여기서 본문이 실행된다
        println!("{text}");
    });
}
```

## async가 만드는 것

| 쓴 것 | 컴파일러가 만드는 것 |
|---|---|
| `async fn f(x: T) -> U` | `fn f(x: T) -> impl Future<Output = U>`. 본문은 future 안으로 들어간다 |
| `async { ... }` | 그 block을 실행하는 future 값. block 자체는 실행되지 않는다 |
| `async move { ... }` | 위와 같고, 쓰는 변수의 소유권을 future 안으로 가져간다 |
| `fut.await` | `fut`를 끝까지 실행하고 `Output` 값을 꺼낸다. 끝나지 않았으면 여기서 멈췄다가 이어서 한다 |

future는 **게으릅니다.** 13장의 iterator가 `next`를 부르기 전에는 아무 일도 하지 않던 것과 같습니다. `thread::spawn`은 closure를 곧바로 실행하기 시작했지만(16.1), future는 만드는 것만으로는 한 줄도 실행되지 않습니다.

`.await`은 값 뒤에 붙습니다. `trpl::get(url).await.text().await`처럼 method chain에 끼워 쓸 수 있습니다.

## runtime

future를 실행하는 코드가 **runtime**입니다. Rust의 표준 라이브러리에는 runtime이 없고, crate로 가져옵니다.

| 코드 | 결과 |
|---|---|
| `async fn main()` | `E0752`. `main`이 돌려준 future를 실행해 줄 것이 없다 |
| `fn` 안에서 `fut.await` | `E0728`. `.await`은 async 함수와 async block 안에서만 쓴다 |
| `trpl::block_on(fut)` | runtime을 만들고, `fut`가 끝날 때까지 **지금 thread를 멈추고** 실행한다. `Output`을 돌려준다 |
| `#[tokio::main] async fn main()` | macro가 위의 `block_on` 모양으로 바꿔 준다. 실제 프로젝트에서 가장 흔한 모양 |

sync 코드에서 async 코드로 들어가는 문은 `block_on` 하나입니다. 그 안쪽에서는 `.await`으로 이어 갑니다.

## 이 장에서 쓰는 crate

Book은 이 장의 코드를 `trpl` crate로 씁니다. `trpl`은 tokio와 futures의 일부에 이름을 붙여 다시 내보내는 얇은 crate입니다.

| `trpl` | 실제 정체 |
|---|---|
| `trpl::block_on(fut)` | tokio의 `Runtime::new().unwrap().block_on(fut)` |
| `trpl::sleep(d)` | `tokio::time::sleep(d)`. thread를 멈추지 않고 기다리는 future |
| `trpl::select(a, b)` | `futures::future::select` 위에 만든 함수 |
| `trpl::spawn_task`, `trpl::join`, `trpl::channel` | 17.2에서 다룬다 |

이 앱의 17장 문제와 실행 창에서는 `trpl`, `tokio`, `futures`를 쓸 수 있습니다. Book의 첫 예제가 쓰는 `trpl::get`과 `trpl::Html`은 없습니다. 문제를 network 없이 실행하기 때문입니다.

## select와 Either

`trpl::select(a, b).await`은 두 future를 함께 실행하다가 **먼저 끝난 쪽의 값**을 돌려줍니다. 어느 쪽이든 이길 수 있으므로 `Result`가 아니라 `Either`로 돌려줍니다.

```rust
match trpl::select(a, b).await {
    Either::Left(value) => ...,      // 첫 번째 인자 a가 먼저 끝났다
    Either::Right(value) => ...,     // 두 번째 인자 b가 먼저 끝났다
}
```

진 쪽의 future는 버려집니다. **future를 버리는 것이 곧 취소입니다.** 그 future는 멈춰 있던 `.await`에서 더 나아가지 않습니다.

## 리뷰어의 체크포인트

- **async 함수를 부르고 `.await`하지 않은 곳.** 값을 쓰는 자리라면 타입 에러로 드러난다. 값을 쓰지 않는 자리(`save(line);`)라면 경고만 나오고, 그 일은 **실행되지 않는다.** `let _ = save(line);`은 경고마저 끈다.
- **future를 만든 순서가 아니라 `.await`한 순서로 실행된다.** `a.await; b.await;`은 `a`가 끝난 뒤에 `b`를 시작한다. 동시에 실행되지 않는다(동시에 하려면 17.2의 `join`).
- **async 코드 안에서 다시 `block_on`을 부르는 곳.** 컴파일되지만 실행하면 panic한다. async 안에서는 `.await`으로 이어야 한다.
- **`select`에서 진 쪽이 하던 일.** 중간에 버려져도 괜찮은 일인지 본다. 파일을 반쯤 쓰다가, 메시지를 queue에서 꺼낸 직후에 버려질 수 있다.
- **`.await`이 어디에 있는가.** 함수가 멈췄다가 이어질 수 있는 자리는 `.await`뿐이다. `.await`과 `.await` 사이의 코드는 끊기지 않고 실행된다.
