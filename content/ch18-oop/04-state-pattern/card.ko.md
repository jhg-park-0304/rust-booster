## 한 줄 모델

**state pattern에서 값은 "지금의 상태"를 trait object로 갖고 있고, 무엇을 할지와 다음 상태가 무엇인지는 그 상태 객체가 정한다.**

```rust
pub struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn content<'a>(&self, _post: &'a Post) -> &'a str { "" }
}
```

Book의 예는 blog post입니다. 초안(`Draft`)으로 시작해 리뷰 요청(`PendingReview`)을 거쳐 승인되면 게시(`Published`)됩니다. 게시된 글만 내용을 보여 줍니다.

## 상태마다 달라지는 것

| 지금의 상태 | `request_review` | `approve` | `content` |
|---|---|---|---|
| `Draft` | `PendingReview`가 된다 | 그대로 | `""` |
| `PendingReview` | 그대로 | `Published`가 된다 | `""` |
| `Published` | 그대로 | 그대로 | 글의 내용 |

이 표의 한 줄이 `impl State for ...` 하나입니다. `Post`의 method는 상태가 무엇인지 묻지 않고 지금의 상태에 일을 넘깁니다. `match`가 한 번도 나오지 않습니다.

## 낯선 모양 셋과 그 이유

**`self: Box<Self>`.** 상태를 바꾸는 method는 옛 상태를 **넘겨받아 없애고** 새 상태를 돌려줍니다. `&self`가 아니라 값으로 받는 것이고, 그 값이 `Box` 안에 있으므로 `Box<Self>`라고 적습니다. 그대로 머무는 상태는 받은 `self`를 다시 돌려줍니다.

**`Option`과 `take()`.** `Post`의 method는 `&mut self`를 받습니다. 빌린 struct의 field에서 값을 꺼내 가면 field가 빈 채로 남으므로 Rust가 막습니다(`E0507`). `Option`에 넣어 두면 `take()`가 값을 꺼내면서 그 자리에 `None`을 남깁니다.

```rust
pub fn request_review(&mut self) {
    if let Some(state) = self.state.take() {            // 잠깐 None
        self.state = Some(state.request_review());      // 다시 Some
    }
}
```

**`content<'a>(&self, post: &'a Post) -> &'a str`.** 상태 객체에는 글이 없습니다. 글은 `Post`에 있으므로 `Post`를 인자로 받아 거기서 빌려 줍니다. 돌려주는 `&str`이 `self`가 아니라 `post`에서 온다는 것을 lifetime으로 적어야 합니다.

## 무엇을 얻고 무엇을 치르는가

| 얻는 것 | 치르는 것 |
|---|---|
| 상태별 규칙이 그 상태의 `impl` 한 곳에 모인다 | 전체 흐름이 여러 `impl`에 흩어진다. 표를 직접 그려 봐야 보인다 |
| 새 상태를 더할 때 `Post`를 고치지 않는다 | 상태들이 서로를 안다. 사이에 상태를 끼우면 앞 상태의 `impl`을 고쳐야 한다 |
| `Post`를 쓰는 쪽은 상태가 있는지도 모른다 | "그대로 머문다"가 상태마다 반복된다. default method로 뺄 수 없다 |
| | 잘못된 순서의 호출(초안에 `approve`)이 조용히 무시된다 |

마지막 줄이 중요합니다. 이 설계에서 잘못된 호출은 에러가 아니라 "아무 일도 일어나지 않음"입니다. 그것이 요구사항에 맞는지는 따로 판단해야 합니다(18.3의 뒷부분은 컴파일 에러로 바꾸는 방법을 다룹니다).

## 리뷰어의 체크포인트

- **`take()` 뒤의 모든 경로.** `take()`와 다시 넣는 줄 사이에 `return`, `?`, panic할 수 있는 호출이 있으면 상태가 `None`으로 남는다. 그 뒤의 `unwrap()`이 panic한다.
- **전이 표를 그린다.** 상태마다 `impl`을 열어 method별로 "어디로 가는가"를 적는다. 빠진 전이와 의도하지 않은 전이는 표에서만 보인다.
- **조용히 무시되는 호출.** "그대로 머문다"가 맞는 동작인가, 호출한 쪽이 알아야 하는 실패인가.
- **상태가 가진 데이터.** 상태 struct에 field가 있으면(승인 횟수 등) 다른 상태로 갔다 돌아올 때 그 값이 어떻게 되는지 본다.
- **`dyn`이 필요한가.** 상태가 몇 개로 정해져 있고 이 crate 안에서 끝나면 enum과 `match`가 더 짧고, 빠진 경우를 컴파일러가 찾아 준다.
