## 한 줄 모델

**`thread::spawn`은 closure를 새 thread에서 실행하고 바로 돌아온다. 그 thread를 기다려 주는 것은 `join`뿐이다. `main`이 끝나면 다른 thread는 하던 일과 상관없이 함께 끝난다.**

```rust
use std::thread;

let handle = thread::spawn(|| {
    println!("worker");        // 새 thread에서 실행된다
});
println!("main");              // spawn은 기다리지 않고 바로 돌아온다
handle.join().unwrap();        // worker가 끝날 때까지 여기서 기다린다
```

## 순서에 대해 믿을 수 있는 것

| 코드 | 보장되는 것 |
|---|---|
| 한 thread 안의 문장들 | 적힌 순서대로 실행된다 |
| `spawn` 뒤의 main 문장과 새 thread의 문장 | **없다.** 실행할 때마다 다를 수 있다 |
| `handle.join()` 다음 문장 | 그 thread의 일이 모두 끝난 뒤에 실행된다 |
| `main`의 끝 | 프로세스가 끝난다. 남은 thread는 중단된다 |

위 코드의 출력은 `main`, `worker` 순서일 수도 있고 `worker`, `main` 순서일 수도 있습니다. "내 컴퓨터에서는 늘 이 순서였다"는 보장이 아닙니다. 운영체제가 어느 thread를 먼저 돌릴지는 코드에 적혀 있지 않습니다.

## JoinHandle

`spawn`은 `JoinHandle<T>`를 돌려줍니다. `T`는 closure가 돌려주는 값의 타입입니다.

```rust
let handle = thread::spawn(|| 2 + 3);     // JoinHandle<i32>
let five = handle.join().unwrap();        // 5
```

| 하는 일 | 결과 |
|---|---|
| `handle.join()` | thread가 끝날 때까지 **지금 thread를 멈추고** 기다린다. closure의 반환값을 `Result`로 돌려준다 |
| handle을 버린다 | thread는 계속 돈다. 기다리거나 값을 받을 방법만 없어진다 |
| `handle.is_finished()` | 기다리지 않고 끝났는지만 알려 준다 |

`join`은 `self`를 받습니다. handle 하나로 한 번만 부를 수 있습니다.

## thread 안의 panic

thread 안에서 panic이 나면 **그 thread만** 끝납니다. panic 메시지는 stderr에 찍히고, 다른 thread와 `main`은 계속 돕니다. 그 사실을 알려 주는 것이 `join()`의 `Err`입니다.

| join 결과를 다루는 방식 | worker가 panic했을 때 |
|---|---|
| `handle.join().unwrap()` | main도 panic한다. exit code는 `101` |
| `match handle.join() { ... }` | main이 계속 돈다. exit code는 main이 정한다 |
| join하지 않는다 | 프로그램 안의 누구도 모른다. stderr의 메시지만 남는다 |

## 리뷰어의 체크포인트

- **`spawn`이 돌려준 handle을 어디서 join하는가.** join이 없으면 `main`이 먼저 끝나서 일이 중간에 끊길 수 있다. 일이 짧은 테스트에서는 드러나지 않는다.
- **결과의 순서가 thread의 실행 순서에 달려 있는가.** thread 안에서 `println!`하거나 공유한 `Vec`에 넣으면 순서가 정해지지 않는다. 순서가 필요하면 값을 `join`으로 돌려받아 main에서 정해진 순서로 쓴다.
- **`thread::sleep`으로 순서를 맞춘 코드.** "100ms면 끝나겠지"는 보장이 아니다. 느린 기계나 부하가 걸린 CI에서 깨진다. `join`이나 channel(16.2)로 바꾼다.
- **spawn하자마자 join하는 코드.** loop 안에서 `thread::spawn(...).join()`을 하면 한 번에 하나씩만 실행된다. 먼저 모두 spawn하고, 그다음에 모두 join해야 동시에 돈다.
- **`join().unwrap()`은 worker의 panic을 main의 panic으로 바꾼다.** 프로그램이 죽어도 되는 자리인지, 나머지 worker의 결과는 살려야 하는지 본다.
- **thread를 몇 개 만드는가.** `spawn`은 운영체제의 thread를 만든다. 입력 하나마다 thread를 만드는 코드는 입력이 수천 개일 때 메모리와 전환 비용이 커진다. 개수를 제한하거나 async(17장)를 쓴다.
