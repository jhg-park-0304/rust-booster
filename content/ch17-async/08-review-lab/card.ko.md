## 이 단원에서 하는 일

앞의 일곱 단원에서는 컴파일러와 실행 결과가 답을 알고 있었습니다. 여기서는 **컴파일되고, 경고도 없고, 테스트의 출력도 맞는 코드**를 봅니다. async 코드가 맞는지는 사람이 판단해야 합니다.

| 종류 | 하는 일 |
|---|---|
| Compare | 같은 출력을 내는 구현 가운데 요구사항에 맞는 것을 고르고 이유를 쓴다 |
| Review | AI가 작성한 코드에 리뷰 코멘트를 단다 |
| Design | 요구사항에 맞는 구조를 고른다 |

답은 채점 기준과 비교해서 평가됩니다. 고른 것이 맞아도 이유가 요구사항과 연결되지 않으면 부분 점수입니다.

## `trpl`에서 tokio로

앞 단원의 코드는 Book을 따라 `trpl` crate로 썼습니다. `trpl`은 tokio와 futures의 이름을 다시 내보내는 얇은 crate입니다. 실제 코드에서는 tokio의 이름을 그대로 보게 되므로 이 단원의 코드는 tokio로 씁니다. 하는 일은 같습니다.

| 앞 단원 | 이 단원 | 다른 점 |
|---|---|---|
| `trpl::block_on(async { .. })` | `#[tokio::main] async fn main() { .. }` | macro가 runtime을 만들고 `main`의 본문을 그 위에서 실행한다 |
| `trpl::spawn_task` | `tokio::spawn` | 같은 함수다 |
| `trpl::sleep` | `tokio::time::sleep` | 같은 함수다 |
| `trpl::join`, `trpl::join!` | `tokio::join!` | 한 task 안에서 함께 poll한다. 결과는 인자 순서의 tuple |
| `trpl::join_all` | `futures::future::join_all` | 같은 함수다 |
| `trpl::select`, `trpl::race` | `tokio::select!` | macro. 아래에서 읽는 법을 본다 |
| 17.3에서 직접 만든 `timeout` | `tokio::time::timeout` | 제때 끝나면 `Ok(값)`, 아니면 `Err` |
| `trpl::channel()` | `tokio::sync::mpsc::unbounded_channel()` | 같은 함수다. 한도가 있는 것은 `mpsc::channel(n)`이고 `send(..).await`로 보낸다 |

`tokio::select!`는 이렇게 읽습니다.

```rust
tokio::select! {
    _ = &mut stop => break,
    job = jobs.recv() => handle(job).await,
}
```

| 자리 | 뜻 |
|---|---|
| `=`의 오른쪽, `=>`의 왼쪽 | 겨루는 future. 모두 함께 poll된다 |
| `=`의 왼쪽 | 먼저 끝난 future의 결과를 받는 pattern |
| `=>`의 오른쪽 | 이긴 쪽의 block. **나머지 future가 버려진 뒤에** 실행된다 |

준비된 branch가 여럿이면 그 가운데 하나를 무작위로 고릅니다. 맨 위에 `biased;`를 쓰면 위에서 아래 순서로 확인합니다.

## 이 장의 관점: 컴파일러가 보증한 것과 보증하지 않은 것

async Rust 코드가 컴파일되었다면 다음은 믿을 수 있습니다.

| 컴파일러가 보증한 것 | 무엇이 지키는가 |
|---|---|
| task가 thread 사이를 옮겨 다녀도 data race가 없다 | `tokio::spawn`이 요구하는 `Send` |
| task가 이미 사라진 값을 가리키지 않는다 | `tokio::spawn`이 요구하는 `'static` |
| 자신을 가리키는 future가 메모리에서 옮겨지지 않는다 | `Pin` |

rustc는 다음을 검사하지 않습니다.

| 검사하지 않는 것 | 예 | 증상 |
|---|---|---|
| future가 어느 `.await`에서 버려지는가 | `timeout`이나 `select!`가 두 단계짜리 변경을 감싼다 | 상태가 반만 바뀐 채 남는다. 에러도 panic도 없다 |
| guard를 쥔 채 무엇을 기다리는가 | guard가 `.await`를 넘는다 | 모두가 그 `.await`만큼 기다린다. 한 task 안이면 멈춘다 |
| 독립된 일이 겹쳐 실행되는가 | `for` 안에서 하나씩 `.await` | 결과는 맞다. 느리다 |
| spawn한 task를 누가 멈추는가 | `JoinHandle`을 버린다 | 아무도 기다리지 않는 일이 계속 돈다 |
| `.await` 없이 얼마나 오래 도는가 | async fn 안의 `std::thread::sleep`, 긴 계산 | 다른 future가 굶는다 |
| queue가 얼마나 쌓이는가 | 한도 없는 channel, event마다 `spawn` | 메모리가 는다 |

16장의 결함은 "타이밍이 맞아야" 나타났습니다. 이 장의 결함은 **느린 상대를 만나야** 나타납니다. 테스트의 대역은 빠르므로 제한 시간에 걸리지 않고, queue가 차지 않고, 걸린 시간은 아무도 재지 않습니다.

## 읽는 순서

**1. `.await`마다 세 가지를 묻는다.**

| 물을 것 | 무엇을 보는가 |
|---|---|
| 여기서 버려져도 되는가 | 이 future를 `timeout`, `select!`, `abort()`가 감싸고 있는가. 이 `.await`의 앞과 뒤가 한 묶음의 변경인가 |
| 여기서 다른 future가 실행되어도 되는가 | 이 `.await`를 넘어 살아 있는 guard가 있는가 |
| 앞 줄을 기다릴 필요가 있었는가 | 이 `.await`가 앞 `.await`의 결과를 쓰는가. 쓰지 않으면 `join`으로 겹칠 수 있다 |

**2. future가 누구의 것인지 본다.**

| 만든 방법 | 누구의 것 | 호출한 쪽이 drop되면 |
|---|---|---|
| `.await`, `join!`, `select!` | 호출한 future 안의 값 | 함께 drop된다 |
| `tokio::spawn` | runtime | 계속 실행된다 |

끝까지 가야 하는 일은 `spawn`이, 호출한 쪽과 함께 멈춰야 하는 일은 `join`이 맞습니다.

**3. `timeout`, `select!`, `abort()`가 감싼 범위를 표시한다.** 그 안에 반만 하고 끝나면 안 되는 일이 있는지 봅니다. `select!`에서 버려질 수 있는 것은 `=>` 왼쪽의 future뿐입니다.

**4. `lock()`마다 guard가 사는 구간을 표시하고, 그 안에 `.await`가 있는지 본다.** 없으면 std의 `Mutex`가 맞습니다.

**5. channel의 한도와 끝을 본다.** 보내는 쪽이 오래 빠를 수 있는데 한도가 없는가. 받는 loop가 끝나려면 어느 `Sender`가 언제 drop되어야 하는가.

## 좋은 리뷰 코멘트의 세 요소

1. **어디.** 줄을 짚습니다.
2. **왜.** 어떤 상황에서 무슨 일이 일어나는지를 씁니다. "cancel safe하지 않다"만으로는 약합니다. "은행이 `LIMIT`보다 느리면 `timeout`이 45번 줄의 `.await`에서 future를 버린다. 41번 줄은 이미 돈을 뺐고 47번 줄은 실행되지 않는다"가 이유입니다.
3. **어떻게.** 구체적인 대안을 씁니다.

## 심각도

| 등급 | 뜻 |
|---|---|
| major | 어떤 상황에서 상태가 틀어진다, 멈춘다, 메모리가 한없이 는다. 요구한 동시성이 나오지 않는다 |
| minor | 동작은 맞지만 필요 없는 비용을 치르거나 읽기 어렵게 만든다 |
| nit | 스타일 |

## 확인하지 않은 주장은 쓰지 않는다

다음은 이 장의 코드에서 문제가 아닙니다.

- **async fn 안의 std `Mutex`가 그 자체로 결함은 아닙니다.** guard가 `.await`를 넘지 않고 짧게 쓰이면 맞는 도구입니다. tokio의 문서도 그렇게 권합니다.
- **`tokio::time::sleep(..).await`는 thread를 막지 않습니다.** 막는 것은 `std::thread::sleep`입니다. 어느 `sleep`인지 `use` 줄에서 확인합니다.
- **`.await`가 붙지 않은 async 호출이 모두 버그는 아닙니다.** `join!`, `timeout`, `tokio::spawn`에 넘겨진 future는 거기서 poll됩니다. 실행되지 않는 것은 어디에도 넘겨지지 않고 버려진 future입니다.
- **`.await`가 없는 구간에는 같은 task의 다른 future가 끼어들지 못합니다.** 한 guard 안에서, `.await` 없이 이어진 확인과 변경은 race가 아닙니다.
- **`join`의 결과 순서는 끝난 순서가 아닙니다.** 인자를 쓴 순서입니다.
- **`tokio::spawn`이 `join`보다 빠른 것은 아닙니다.** 기다리는 일이 대부분이라면 `join`으로도 대기가 똑같이 겹칩니다.

실제로 틀어지거나 멈추는 상황을 짚을 수 있을 때 씁니다. 확신이 없으면 질문으로 씁니다. 이 단원의 채점도 틀린 주장을 따로 셉니다.

## 이 장의 체크리스트

- **취소.** `timeout`, `select!`, `abort()`가 감싼 범위 안에 두 단계짜리 변경이 있는가.
- **guard.** `.await`를 넘어 사는 guard가 있는가.
- **순차.** `for` 안의 `.await`가 독립된 일을 하나씩 기다리고 있는가.
- **소유.** `tokio::spawn`한 task를 누가 기다리고, 누가 멈추는가. handle을 버렸는가.
- **blocking.** async fn 안에 `.await` 없이 오래 걸리는 호출이 있는가.
- **한도.** channel과 task의 수에 한도가 있는가. 가득 차면 누가 기다리는가.
- **끝.** 종료 신호가 future인가. 기다리는 task를 깨울 수 있는가.
- **필요.** `Pin<Box<dyn Future>>`, tokio의 `Mutex`, `spawn`이 정말 필요한 자리인가. `async fn`, std의 `Mutex`, `join`으로 되는가.
