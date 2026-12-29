## 한 줄 모델

**`unsafe`는 검사를 끄는 스위치가 아니라 "이 조건은 rustc 대신 내가 확인했다"는 서명이다.**

rustc는 증명할 수 없는 코드를 거절합니다. 그중에는 실제로는 옳은 코드도 있습니다. 하드웨어나 OS를 직접 다루는 코드, 겹치지 않는 두 조각을 동시에 빌리는 코드가 그렇습니다. `unsafe`는 그런 자리에서 사람이 책임을 넘겨받는 문법입니다.

## `unsafe`가 더 허락하는 다섯 가지

| | 하는 일 | 다루는 곳 |
|---|---|---|
| 1 | raw pointer를 따라가기 (`*p`) | 이 과 |
| 2 | `unsafe` 함수나 method 부르기 | 이 과 |
| 3 | `static mut`을 읽거나 바꾸기 | 다음 과 |
| 4 | `unsafe` trait 구현하기 | 다음 과 |
| 5 | `union`의 field 읽기 | 다음 과 |

이것이 전부입니다. borrow checker, 타입 검사, index 검사는 `unsafe` 안에서도 **그대로** 돕니다. borrow 에러를 `unsafe`로 감싸도 같은 에러가 나옵니다.

## undefined behavior

`unsafe`에서 확인한 조건이 틀리면 결과는 panic이 아니라 **undefined behavior**(UB)입니다. 컴파일러는 UB가 없다고 믿고 최적화하므로, UB가 있는 프로그램에는 어떤 약속도 남지 않습니다. 죽을 수도 있고, 틀린 값을 낼 수도 있고, **오늘은 맞는 값을 낼 수도** 있습니다. 그래서 "돌려 봤더니 된다"는 `unsafe` 코드의 근거가 되지 못합니다.

## raw pointer

```rust
let mut num = 5;
let r = &raw const num;      // *const i32
let w = &raw mut num;        // *mut i32

unsafe { *w += 1 };          // 따라갈 때만 unsafe
```

| | `&T` / `&mut T` | `*const T` / `*mut T` |
|---|---|---|
| 읽기와 쓰기가 함께 있기 | 안 된다 | 된다 |
| 가리키는 값이 살아 있다는 보장 | 있다 | 없다 |
| null일 수 있는가 | 없다 | 있다 |
| `Copy`인가 | `&T`만 | 둘 다 |
| 만들기 | safe | safe |
| 따라가기 | safe | **`unsafe`** |

`p.is_null()`은 주소가 0인지만 봅니다. 값이 drop된 뒤에도 pointer는 예전 주소를 그대로 갖고 있으므로, null이 아니라는 것은 살아 있다는 뜻이 아닙니다.

`p.add(n)`은 byte가 아니라 원소 `n`개만큼 옮깁니다. 같은 할당 안이나 바로 끝까지만 갈 수 있고, 그보다 나가면 **읽지 않아도** UB입니다.

## `unsafe fn`과 `unsafe { }`

같은 단어가 반대 방향의 두 가지를 뜻합니다.

```rust
/// # Safety
/// `p` must point to a live, initialized `i32`.
unsafe fn read(p: *const i32) -> i32 {      // 부르는 쪽에게 조건을 건다
    // SAFETY: the caller promised that p is valid.
    unsafe { *p }                            // 그 조건을 확인했다고 말한다
}
```

- `unsafe fn`은 **조건을 거는 쪽**입니다. 조건은 `# Safety` 문서 주석에 적습니다.
- `unsafe { }`는 **조건을 지킨 쪽**입니다. 근거는 `// SAFETY:` 주석에 적습니다.
- `unsafe fn`의 본문도 저절로 허락되지 않습니다. 안에서 필요한 곳에 다시 block을 씁니다.

두 주석은 rustc가 요구하는 문법이 아니라 관례입니다. 하지만 이것이 없으면 리뷰할 수 없습니다.

## safe abstraction

`unsafe`를 쓴다고 해서 함수 전체가 `unsafe fn`이 되어야 하는 것은 아닙니다. **어떤 인자로 불러도 UB가 나지 않게** 막아 두면 보통 함수로 내놓을 수 있습니다.

```rust
fn split_at_mut(values: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = values.len();
    let ptr = values.as_mut_ptr();
    assert!(mid <= len);                     // 이 줄이 아래를 안전하게 만든다
    unsafe {
        (slice::from_raw_parts_mut(ptr, mid),
         slice::from_raw_parts_mut(ptr.add(mid), len - mid))
    }
}
```

`Vec`, `String`, `Rc`, `Mutex`가 모두 이렇게 만들어져 있습니다. 안쪽에는 `unsafe`가 있고, 바깥에서는 볼 필요가 없습니다.

## 리뷰어의 체크포인트

- 이 `unsafe`가 정말 필요한가. `split_at_mut`, `get_disjoint_mut`, `last()`, iterator처럼 이미 있는 safe API로 되는 경우가 많다.
- `// SAFETY:` 주석이 있는가. "안전함"이 아니라 **왜** 안전한지, 문서의 조건 하나하나에 답하는가.
- 그 근거가 되는 검사(`assert!`, 길이 비교)가 `unsafe`보다 앞에 있는가. `debug_assert!`라면 release build에서는 사라진다.
- 보통 `fn`인데 특정 인자에서 UB가 날 수 있는가. 그렇다면 검사를 넣거나 `unsafe fn`이어야 한다.
- block이 필요한 식보다 넓지 않은가. 넓으면 다음에 끼어든 `unsafe` 동작이 아무 표시 없이 통과한다.
