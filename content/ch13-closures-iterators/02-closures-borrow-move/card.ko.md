## 한 줄 모델

**closure는 body가 하는 일에 필요한 만큼만 붙잡는다. 읽기만 하면 `&`, 바꾸면 `&mut`, 값이 필요하면 값 자체. `move`를 붙이면 언제나 값을 가져간다.**

함수가 parameter를 받는 세 가지 방식과 같습니다. 다른 점은 closure에서는 그 선택이 signature에 적히지 않고 **body에서 정해진다**는 것입니다.

| body가 하는 일 | capture하는 것 | closure가 쓰이는 동안 바깥에서 그 변수를 |
|---|---|---|
| 읽는다. `println!("{list:?}")` | `&list` | 읽을 수 있다 |
| 바꾼다. `list.push(7)` | `&mut list` | 읽을 수도 바꿀 수도 없다 |
| `move`가 붙어 있다 | `list` 자체 | 쓸 수 없다. 옮겨졌다 |

## 빌림은 정의부터 마지막 호출까지 이어진다

closure는 정의될 때 빌리고, 마지막으로 호출된 뒤에 돌려줍니다. 그 사이의 코드는 4장의 borrow 규칙을 그대로 받습니다.

```rust
let mut list = vec![1, 2, 3];
let mut add_seven = || list.push(7);   // 여기서 &mut list를 빌린다

println!("{list:?}");                  // E0502: 아직 빌려 준 상태다
add_seven();                           // 마지막 호출
println!("{list:?}");                  // OK. 빌림이 끝났다
```

closure를 정의한 줄에는 `&mut`이라는 글자가 없습니다. 빌림이 있다는 것은 body를 읽어야 알 수 있습니다.

값을 바꾸는 closure는 호출할 때마다 자기 안의 `&mut`을 쓰므로, closure를 담은 변수에도 `mut`이 필요합니다. `let mut add_seven`입니다.

## move: 빌리지 말고 가져가라

`move`를 붙이면 body가 읽기만 하더라도 값의 ownership을 closure 안으로 옮깁니다.

```rust
let show = move || println!("{list:?}");
// 이 아래에서 list는 쓸 수 없다
```

필요한 때는 **closure가 그 변수보다 오래 살 수 있을 때**입니다.

| 상황 | `move`가 없으면 |
|---|---|
| `thread::spawn(\|\| ...)`에 넘긴다 | `E0373`. 새 thread가 `main`보다 오래 돌 수 있다 |
| 함수가 closure를 돌려준다 | `E0373`. 함수가 끝나면 지역 변수가 사라진다 |

두 경우 모두 rustc가 `move`를 붙이라고 제안합니다.

`Copy` 타입은 옮겨지지 않고 **복사됩니다.** `move` closure가 정수 `count`를 capture하면 closure는 자기만의 `count`를 갖고, 바깥의 `count`는 그대로 남아 여전히 쓸 수 있습니다. closure 안에서 값을 바꿔도 바깥에는 보이지 않습니다.

## 리뷰어의 체크포인트

- **closure의 정의와 마지막 호출 사이에 capture된 변수를 쓰는 코드가 있는가.** 컴파일러가 막아 주지만, 에러를 없애려고 `clone`이나 `move`를 붙인 흔적이 남는다.
- **`move`가 붙은 closure가 `Copy` 값을 바꾸는가.** 카운터가 올라가지 않는 버그가 된다. 컴파일은 된다.
- **`move` 앞의 `clone`.** `let for_thread = list.clone();` 다음에 `move` closure가 오는 것은 정상적인 관용이다. 원본을 계속 써야 할 때 복사본을 넘긴다.
- **`move`가 꼭 필요한가.** 같은 함수 안에서 바로 호출하고 끝나는 closure에는 대개 필요 없다. 붙어 있으면 그 뒤에서 변수를 못 쓰게 된다.
