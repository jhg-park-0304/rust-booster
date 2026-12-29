Python에도 `enum.Enum`과 `match`가 있고, 상태마다 class를 둘 수도 있습니다. 모양은 같게 쓸 수 있지만, Rust에서 컴파일러가 해 주는 확인 둘이 Python에서는 실행 중에도 일어나지 않습니다.

| | Python | Rust |
|---|---|---|
| 상태 목록 | `class State(enum.Enum)` | `enum State` |
| 다루지 않은 상태 | 어느 `case`에도 걸리지 않고 지나간다 | `E0004`로 컴파일되지 않는다 |
| 그 상태에 없는 method | 부를 때 `AttributeError` | `E0599`로 컴파일되지 않는다 |
| 전이한 뒤의 옛 객체 | 그대로 살아 있고 계속 쓸 수 있다 | 옮겨졌다. 쓰면 `E0382` |
| 실패할 수 있는 전이 | 예외를 던지거나 `None`을 돌려준다 | `Result<다음 상태, Self>` |
| 문자열에서 상태 만들기 | `State("draft")`. 없는 값이면 `ValueError` | `match`로 직접 쓰고 `Result`를 돌려준다 |

**다루지 않은 상태는 조용히 지나간다.**

```python
def can_edit(state):
    match state:
        case State.DRAFT | State.PENDING:
            return True
        case State.PUBLISHED:
            return False

can_edit(State.ARCHIVED)    # None
```

`ARCHIVED`를 나중에 더했다면 이 함수는 에러 없이 `None`을 돌려주고, `if can_edit(...)`는 그것을 `False`로 읽습니다. 맞는 답일 수도 있지만 누가 정한 답은 아닙니다. Rust의 `match`는 같은 자리에서 컴파일을 멈춥니다. Python에서 이 확인을 받으려면 마지막에 `case _: typing.assert_never(state)`를 두고 mypy나 pyright를 돌려야 합니다. 실행하는 Python 자체는 확인하지 않습니다.

Rust에서 `_ => true`를 쓰면 Python과 같은 처지가 됩니다. 이 단원의 첫 문제가 그것입니다.

**옛 상태 객체가 사라지지 않는다.**

```python
draft = DraftPost()
draft.add_text("salad")
pending = draft.request_review()
draft.add_text(" and soup")      # 실행된다
```

Python의 `request_review`는 새 객체를 돌려줄 뿐이고, `draft`는 여전히 초안 객체를 가리킵니다. 리뷰에 들어간 글과 계속 고쳐지는 초안이 함께 있게 됩니다. "상태가 바뀌면 옛 것은 쓸 수 없다"를 Python에서는 약속으로만 지킬 수 있습니다.

Rust의 `fn request_review(self)`는 `draft`를 **옮겨 받습니다.** 그 뒤에 `draft`를 쓰는 줄은 `E0382`입니다. 4장에서 배운 move가 여기서는 "상태 전이는 한 번만, 되돌릴 수 없이 일어난다"를 지켜 주는 도구로 쓰입니다. 상태를 타입으로 표현하는 방법이 Rust에서 유난히 잘 맞는 이유입니다.

**Python 개발자가 조심할 점.**

- Python에서 상태별 class를 만들면 "없는 method를 부르면 실행 중에 터진다"까지만 얻습니다. Rust에서는 같은 구조로 컴파일 에러를 얻으므로, Python에서는 과하다고 느꼈던 설계가 Rust에서는 값을 합니다.
- 반대로 상태가 DB나 요청에서 문자열로 들어오는 프로그램에서는 Python처럼 enum 하나로 두는 쪽이 자연스럽습니다. 타입으로 나눈 값은 한 list에 섞어 담을 수 없습니다(Python의 list는 무엇이든 담지만 Rust의 `Vec`은 한 타입만 담습니다).
- `Result<Post, PendingReviewPost>`처럼 **실패한 쪽에 원래 값을 돌려주는** 모양은 Python에 없는 관용입니다. 값을 넘겨받아 소비했기 때문에, 실패했을 때 돌려주지 않으면 호출한 쪽은 그 글을 다시 볼 방법이 없습니다.
