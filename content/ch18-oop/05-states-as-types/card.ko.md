## 한 줄 모델

**상태를 enum으로 두면 컴파일러가 "모든 상태를 다뤘는가"를 확인하고, 상태마다 타입을 두면 "지금 이 상태에서 할 수 있는 일인가"를 확인한다.**

```rust
// enum: 상태는 실행 중에 바뀌는 값이다
enum State { Draft, PendingReview, Published }
struct Post { state: State, content: String }

// 타입: 상태가 바뀌면 타입이 바뀐다
struct DraftPost { content: String }
struct PendingReviewPost { content: String }
struct Post { content: String }            // 게시된 글만 Post다
```

앞 단원의 `Box<dyn State>`까지 합치면 같은 blog post를 표현하는 방법이 셋입니다. Book은 trait object로 만든 뒤 "왜 enum이 아닌가"를 묻고, 마지막에 타입으로 다시 만듭니다.

## 세 가지 표현

| | `Box<dyn State>` | enum과 `match` | 상태마다 타입 |
|---|---|---|---|
| 상태를 알게 되는 때 | 실행 중 | 실행 중 | 컴파일할 때 |
| 잘못된 순서의 호출 | 조용히 무시된다 | `match`의 arm이 정한 대로 | 컴파일 에러(`E0599`) |
| 상태를 더하면 | struct와 `impl` 하나를 더한다 | 빠진 `match`마다 `E0004` | 타입과 전이 method를 더한다 |
| 다른 crate가 상태를 더하기 | 된다 | 안 된다 | 안 된다 |
| 여러 상태를 한 `Vec`에 | 된다 | 된다 | 안 된다(`E0308`). enum으로 감싸야 한다 |
| 저장된 값에서 상태 만들기 | 된다 | 된다 | 감싸는 enum이 있어야 한다 |
| 규칙이 모이는 곳 | 상태별 `impl` | 동작별 `match` | 타입별 `impl` |

## enum으로 쓰면

`match`는 모든 variant를 다뤄야 컴파일됩니다. 상태를 하나 더하면 그 상태를 다루지 않은 `match`가 전부 `E0004`로 드러납니다. Book이 단점으로 꼽은 "확인하는 곳마다 `match`가 필요하다"의 다른 면입니다.

```rust
match self.state {
    State::Published => false,
    _ => true,                 // 나중에 더한 상태도 여기로 온다
}
```

**`_`는 그 검사를 끕니다.** 위 코드는 `Archived`를 더해도 그대로 컴파일되고, 보관된 글이 "고칠 수 있음"이 됩니다.

variant가 데이터를 갖고 있을 때 `&mut self` 뒤에서 상태를 바꾸려면 `Box<dyn State>` 때와 같은 문제를 만납니다(`E0507`). `Option`이 없으므로 `std::mem::replace`나 `std::mem::take`로 꺼냅니다.

## 타입으로 쓰면

```rust
impl DraftPost {
    fn request_review(self) -> PendingReviewPost {      // &self가 아니라 self
        PendingReviewPost { content: self.content }
    }
}
```

- **없는 method는 부를 수 없다.** `DraftPost`에는 `content`가, `Post`에는 `add_text`가 없다. `E0599`.
- **옛 상태는 사라진다.** 전이 method가 `self`를 값으로 받으므로, 리뷰를 요청한 뒤에 초안 변수를 쓰면 `E0382`.
- **실패할 수 있는 전이는 `Result<다음 상태, Self>`를 돌려준다.** 실패했을 때 글을 돌려줘야 한다. 그러지 않으면 값이 소비되어 글이 사라진다.
- **쓰는 쪽이 상태를 안다.** `let post = post.request_review();`처럼 돌아온 값을 다시 받아야 한다. Book의 말대로 이것은 더 이상 object-oriented state pattern이 아니다.

## 무엇을 고를까

| 요구사항 | 맞는 표현 |
|---|---|
| 상태 목록이 열려 있다. 다른 crate나 plugin이 더한다 | `Box<dyn State>` |
| 상태가 저장소나 입력에서 오고, 여러 상태의 값을 함께 다룬다 | enum |
| 잘못된 순서가 실행되기 전에 막혀야 한다. 흐름이 코드에 적혀 있다 | 상태마다 타입 |
| 둘 다 필요하다 | 타입을 만들고 enum으로 감싼다 |

## 리뷰어의 체크포인트

- **상태 enum의 `match`에 `_`가 있는가.** `matches!`와 `if let`도 같다. 새 상태가 그 줄에서 어떻게 되는지 직접 따져 본다.
- **조용히 무시되는 호출이 있어도 되는가.** 안 된다면 `Result`를 돌려주거나 타입으로 막는다.
- **전이 method가 `self`를 값으로 받는가.** `&self`를 받으면 옛 상태의 값이 그대로 남아 계속 쓰인다.
- **실패한 전이가 값을 돌려주는가.** `Result<Post, ()>`나 `Option<Post>`는 실패와 함께 글을 버린다.
- **상태가 실행 중에 정해지는가.** 타입만으로는 "DB에서 읽은 글"을 표현할 수 없다. 어디에서 enum이 필요한지 본다.
