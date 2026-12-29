state pattern은 Python으로도 흔히 씁니다. 구조는 같고, Rust에서는 ownership 때문에 모양 셋이 더해집니다.

| | Python | Rust |
|---|---|---|
| 상태의 인터페이스 | 관례나 `abc.ABC` | `trait State` |
| 지금의 상태를 담는 field | `self.state = Draft()` | `state: Option<Box<dyn State>>` |
| 상태 바꾸기 | `self.state = self.state.request_review()` | `take()`로 꺼내고 다시 넣는다 |
| 옛 상태 객체 | 가리키는 곳이 없어지면 언젠가 정리된다 | `self: Box<Self>`로 넘겨받아 그 자리에서 정리되거나 재사용된다 |
| 빠뜨린 method | 부를 때 `AttributeError` (`ABC`면 객체를 만들 때 `TypeError`) | `E0046`으로 컴파일되지 않는다 |
| 상태가 글을 읽기 | `post.content`를 그냥 읽는다 | `post`를 빌려 받고 lifetime을 적는다 |

**같은 pattern의 Python 코드.**

```python
class Draft:
    def request_review(self):
        return PendingReview()

    def approve(self):
        return self

    def content(self, post):
        return ""

class Post:
    def __init__(self):
        self.state = Draft()
        self.text = ""

    def request_review(self):
        self.state = self.state.request_review()

    def content(self):
        return self.state.content(self)
```

`self.state = self.state.request_review()` 한 줄이 Rust에서는 그대로 쓰이지 못합니다(`E0507`). Python에서는 `self.state`가 객체를 가리키는 이름일 뿐이어서, method가 도는 동안 옛 상태 객체를 `self.state`와 method의 `self`가 함께 가리켜도 문제가 없습니다. Rust에서 `request_review(self: Box<Self>)`는 상태를 **옮겨 받습니다.** 옮기고 나면 `self.state`는 잠깐 비게 되는데, `&mut self`로 빌린 struct에 빈 field가 있어서는 안 됩니다. `Option`과 `take()`는 그 "잠깐 빈 상태"를 `None`이라는 값으로 드러내는 장치입니다.

**Python에 없는 버그가 생긴다.** Python의 한 줄은 예외가 나면 대입이 일어나지 않아 `self.state`가 옛 상태 그대로 남습니다. Rust에서는 `take()`와 다시 넣는 줄이 떨어져 있어서, 그 사이에서 함수를 빠져나가면 상태가 `None`으로 남습니다. 이 단원의 Run 문제가 그것입니다.

**Python에 흔한 지름길이 없다.** Python에서는 상태를 문자열 field로 두고 `if self.state == "draft":`로 갈라 쓰는 코드가 많습니다. 오타가 나도(`"drafts"`) 실행은 되고, 어느 분기에도 걸리지 않을 뿐입니다. Rust에서 같은 일을 하려면 enum을 쓰고(18.3의 뒷부분), 그러면 없는 variant는 컴파일되지 않고 빠진 분기는 `E0004`로 드러납니다.

**Python 개발자가 조심할 점.** Python에서 state pattern이 편했다고 Rust에서도 `Box<dyn State>`부터 꺼낼 필요는 없습니다. Rust에는 enum이 있고, 상태가 몇 개로 정해져 있을 때는 그쪽이 더 단순한 경우가 많습니다. trait object로 만든 state pattern은 "다른 crate가 상태를 더할 수 있어야 한다"처럼 열려 있어야 할 때 값을 합니다.
