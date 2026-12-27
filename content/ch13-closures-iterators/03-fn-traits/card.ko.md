## 한 줄 모델

**closure가 capture한 값으로 body에서 무엇을 하는지가, 그 closure를 몇 번 부를 수 있는지를 정한다.**

| body가 capture한 값으로 하는 일 | 구현하는 trait | 부를 수 있는 횟수 |
|---|---|---|
| closure 밖으로 옮긴다 | `FnOnce` | 한 번 |
| 바꾼다 | `FnMut`, `FnOnce` | 여러 번 |
| 읽기만 한다. 또는 capture가 없다 | `Fn`, `FnMut`, `FnOnce` | 여러 번 |

세 trait은 포함 관계입니다. `Fn`인 closure는 `FnMut`이기도 하고, `FnMut`인 closure는 `FnOnce`이기도 합니다. **모든 closure는 `FnOnce`입니다.** 어떤 closure든 한 번은 부를 수 있기 때문입니다.

컴파일러가 body를 보고 알맞은 trait을 자동으로 구현합니다. 직접 적는 곳은 closure를 **받는** 쪽입니다.

## 값을 밖으로 옮긴다는 것

```rust
let name = String::from("Ferris");
let take_name = move || name;    // body가 name을 돌려준다 = 밖으로 옮긴다

let first = take_name();         // name이 closure를 떠났다
let second = take_name();        // E0382: closure에는 더 줄 것이 없다
```

`move` 키워드와 헷갈리기 쉽습니다. 둘은 방향이 반대입니다.

| | 뜻 | 호출 횟수에 주는 영향 |
|---|---|---|
| `move` 키워드 | 값이 closure **안으로** 들어온다 | 없다 |
| body가 값을 옮긴다 | 값이 closure **밖으로** 나간다 | `FnOnce`만 된다 |

`move || println!("{list:?}")`는 `move`가 붙었지만 body가 읽기만 하므로 `Fn`입니다. 몇 번이든 부를 수 있습니다.

## 받는 쪽의 bound: 내가 이 closure를 어떻게 부를 것인가

```rust
fn repeat(times: u32, mut action: impl FnMut()) {
    for _ in 0..times {
        action();
    }
}
```

| parameter의 bound | 함수가 하는 약속 | 넘길 수 있는 closure |
|---|---|---|
| `impl FnOnce()` | 많아야 한 번 부른다 | 모든 closure |
| `impl FnMut()` | 여러 번 부를 수 있다 | 값을 밖으로 옮기지 않는 closure |
| `impl Fn()` | 여러 번 부르고, 호출이 상태를 바꾸지 않는다고 가정한다 | 읽기만 하는 closure |

위로 갈수록 함수가 할 수 있는 일은 줄고, 받을 수 있는 closure는 늘어납니다. 표준 library도 필요한 만큼만 요구합니다.

| method | bound | 이유 |
|---|---|---|
| `Option::unwrap_or_else` | `FnOnce() -> T` | 많아야 한 번 부른다 |
| `slice::sort_by_key` | `FnMut(&T) -> K` | 항목마다 부른다 |

`FnMut`을 받아서 부르려면 parameter에 `mut`이 필요합니다. `mut action: impl FnMut()`입니다.

## 에러 읽기

| 에러 | 일어난 일 |
|---|---|
| `E0507` cannot move out of `x`, a captured variable in an `FnMut` closure | 여러 번 부르는 자리에, 값을 밖으로 옮기는 closure를 넘겼다 |
| `E0594`, `E0596` ... a captured variable in a `Fn` closure | `Fn`을 요구하는 자리에, 값을 바꾸는 closure를 넘겼다 |
| `E0382` use of moved value (closure의 이름) | `FnOnce`인 closure를 두 번 불렀다 |

## 리뷰어의 체크포인트

- **bound가 필요 이상으로 좁지 않은가.** 한 번만 부르는데 `Fn`을 요구하면 호출하는 쪽이 넘길 수 있는 closure가 줄어든다. 한 번이면 `FnOnce`, 여러 번이면 `FnMut`, 상태를 바꾸지 않아야 할 이유가 있을 때만 `Fn`.
- **`E0507`을 `clone()`으로 지운 자리.** closure가 불릴 때마다 복사가 일어난다. 그것이 의도한 동작인지 본다.
- **`move`와 `FnOnce`를 섞어 설명한 코멘트.** `move`는 호출 횟수를 바꾸지 않는다.
- **호출 횟수에 기대는 closure.** `sort_by_key`의 closure가 몇 번 불리는지는 정해져 있지 않다. 그 안에서 센 숫자를 결과로 쓰는 코드는 의심한다.
