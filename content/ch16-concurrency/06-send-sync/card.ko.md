## 한 줄 모델

**`Send`는 "이 값을 다른 thread로 옮겨도 된다", `Sync`는 "이 값을 여러 thread가 `&`로 함께 봐도 된다"는 표시다. 둘 다 method가 없는 trait이고, 컴파일러가 타입의 구성 요소를 보고 자동으로 붙인다.**

두 trait는 한 문장으로 이어져 있습니다. **`T`가 `Sync`라는 것은 `&T`가 `Send`라는 것과 같습니다.** reference를 다른 thread로 보내도 되면, 그 값은 여러 thread가 함께 봐도 되는 값입니다.

## 타입별로

| 타입 | `Send` | `Sync` | 이유 |
|---|---|---|---|
| `i32`, `String`, `Vec<String>` | O | O | 공유된 상태가 없다. `&`로는 바꿀 수 없다 |
| `Rc<T>` | X | X | count를 보통의 덧셈으로 센다 |
| `Cell<T>`, `RefCell<T>` | O | X | 통째로 옮기는 것은 괜찮다. `&`로 바꿀 수 있는데, 그 검사가 thread에 안전하지 않다 |
| `Mutex<T>` | O | O | `&`로 바꿀 수 있지만 lock이 한 번에 한 thread만 들여보낸다 |
| `Arc<T>` | `T`가 `Send`이고 `Sync`일 때 | 같다 | `Arc`를 보내면 안의 `T`를 여러 thread가 함께 보게 된다 |
| `MutexGuard<T>` | X | O | 잠근 thread가 풀어야 한다 |
| `mpsc::Receiver<T>` | O | X | 받는 쪽은 하나다. 옮길 수는 있고, 함께 쓸 수는 없다 |

표의 O는 안의 `T`도 조건을 채울 때의 이야기입니다. `Mutex<T>`는 `T`가 `Send`여야 `Send`이고 `Sync`입니다. `Mutex<Rc<i32>>`는 `Sync`가 아닙니다.

## 자동으로 정해진다

```rust
struct Job {
    id: u32,              // Send
    label: Rc<String>,    // Send가 아니다
}                         // 그래서 Job도 Send가 아니다
```

struct와 enum은 **field가 모두 `Send`일 때만** `Send`이고, `Sync`도 같습니다. closure는 capture한 값이 모두 `Send`면 `Send`입니다. 직접 `impl`하지 않습니다. field 하나를 `Rc`로 바꾸면 그 타입을 담은 모든 타입이 함께 `Send`를 잃습니다.

## 어디서 요구되는가

| 자리 | 요구 |
|---|---|
| `thread::spawn(f)` | `f`가 `Send + 'static`, 돌려주는 값이 `Send + 'static` |
| scope 안의 `s.spawn(f)` | `f`가 `Send`. `'static`은 요구하지 않는다 |
| thread로 넘기는 `Sender<T>`, `Receiver<T>` | `T`가 `Send` |
| thread로 넘기는 `Arc<T>` | `T`가 `Send + Sync` |

`Send`와 `Sync`는 이 signature들에 적힌 bound일 뿐입니다. thread에 대한 특별한 규칙이 언어에 있는 것이 아니라, trait bound가 일을 합니다. 직접 쓰는 generic 함수도 값을 thread로 넘긴다면 같은 bound를 적어야 합니다.

```rust
fn run_later<T: Display + Send + 'static>(value: T) -> JoinHandle<()> {
    thread::spawn(move || println!("{value}"))
}
```

## 에러 읽기

| 첫 줄 | 빠진 것 |
|---|---|
| `` `X` cannot be sent between threads safely`` | `X`가 `Send`가 아니다 |
| `` `X` cannot be shared between threads safely`` | `X`가 `Sync`가 아니다 |

첫 줄의 `X`가 **원인이 되는 가장 안쪽 타입**입니다. 그 아래 `note:`들은 그 타입에서 closure까지 올라가는 길을 보여 줍니다.

```text
error[E0277]: `Rc<String>` cannot be sent between threads safely
note: required because it appears within the type `Job`
note: required because it's used within this closure
note: required by a bound in `spawn`
```

아래에서 위로 읽으면 "`spawn`이 closure에게 `Send`를 요구하고, closure는 `Job`을 갖고 있고, `Job` 안에 `Rc<String>`이 있다"입니다. 고칠 곳은 첫 줄의 타입입니다.

## 고치는 방향

| 걸린 타입 | 바꿀 것 |
|---|---|
| `Rc<T>` | `Arc<T>` |
| `RefCell<T>` | `Mutex<T>` 또는 `RwLock<T>` |
| `Cell<i32>` | `AtomicI32` 같은 atomic |
| 공유할 필요가 없었다 | 값을 `move`로 넘기거나, 결과를 돌려받는다 |

## unsafe impl

```rust
unsafe impl Send for Stats {}     // 컴파일러의 검사를 끈다
```

이 한 줄은 에러를 없앱니다. 안전하게 만들어 주지는 않습니다. "이 타입은 thread 사이에서 안전하다"를 **작성자가 직접 보증한다**는 선언이고, 틀리면 data race가 됩니다. lock이나 channel 같은 도구를 직접 만드는 코드가 아니라면 쓸 일이 없습니다.

## 리뷰어의 체크포인트

- **`unsafe impl Send`, `unsafe impl Sync`.** 왜 안전한지 설명하는 주석이 있는가. 설명이 "컴파일이 안 돼서"라면 타입을 바꿔야 하는 코드다.
- **thread로 넘어가는 타입에 `Rc`, `RefCell`, `Cell` field를 더하는 변경.** 컴파일이 깨지면 그것이 정상이다. 깨진 곳을 `unsafe`로 덮지 않았는지 본다.
- **공개 타입에 `Rc` field를 더하는 변경.** 그 타입은 조용히 `Send`가 아니게 된다. 그 타입을 thread로 넘기던 사용자의 코드가 깨진다.
- **값을 thread로 넘기는 generic 함수의 bound.** `T: Send + 'static`이 있는가.
- **`Arc<RefCell<T>>`, `Rc<Mutex<T>>` 같은 섞인 조합.** 앞의 것은 thread로 보낼 수 없고, 뒤의 것은 thread 하나에서 쓸모없는 lock 비용을 낸다. 둘 다 의도를 다시 물어야 한다.
