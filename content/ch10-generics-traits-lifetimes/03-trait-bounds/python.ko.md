Python 함수는 인자에게 아무 조건도 걸지 않습니다. `def notify(item): print(item.summarize())`는 `summarize`가 있는 객체면 무엇이든 받고, 없는 객체가 들어오면 그 줄에서 `AttributeError`가 납니다. 타입 힌트 `item: Summary`를 적어도 실행에는 영향이 없습니다.

| | Python | Rust |
|---|---|---|
| 조건을 적는 곳 | 없다. 힌트나 docstring에 적는다 | 시그니처의 bound |
| 조건을 지키지 않는 값을 넘기면 | 본문이 그 method를 부르는 순간 에러 | 호출하는 줄에서 컴파일 에러 |
| 본문이 조건에 없는 일을 하면 | 그 객체가 우연히 지원하면 된다 | 본문에서 컴파일 에러 |
| 실행 중 타입 확인 | `isinstance(x, Summary)` | 필요 없다. 컴파일할 때 끝난다 |

`typing.Protocol`이 bound와 가장 비슷합니다. "이 method들이 있는 타입"이라는 조건을 이름으로 만들고, mypy가 호출하는 쪽을 검사합니다. Rust와 다른 점은 둘입니다. 검사를 건너뛰고 실행할 수 있다는 것, 그리고 class가 `Protocol`을 구현한다고 선언하지 않아도 method 이름만 맞으면 통과한다는 것입니다. Rust에서는 method 이름이 같아도 `impl Summary for Post`가 없으면 `Post`는 `Summary`가 아닙니다.

**돌려주는 타입**이 가장 크게 다릅니다.

```python
def latest(breaking):
    if breaking:
        return Article("Rust 2.0")
    return Post("nothing new")
```

Python에서는 흔한 코드입니다. Rust의 `-> impl Summary`는 이렇게 쓸 수 없습니다. 함수 하나는 한 가지 타입만 돌려줍니다. 호출한 쪽이 받을 값의 크기와 불릴 method를 컴파일할 때 정하기 때문입니다. 갈래마다 다른 타입을 돌려주려면 enum으로 감싸거나, 18장에서 다루는 `Box<dyn Summary>`를 씁니다.

비교도 다릅니다. Python의 `max`와 Rust에서 `>`로 짠 `largest`는 `NaN`에 대해 똑같이 동작합니다.

| | Python `max(...)` | Rust `largest(...)` |
|---|---|---|
| `[1.0, nan, 3.0]` | `3.0` | `3` |
| `[nan, 1.0, 3.0]` | `nan` | `NaN` |

두 언어 모두 `NaN`과의 비교는 언제나 거짓입니다. 차이는 타입에 있습니다. Rust는 "언제나 순서를 정할 수 있는 타입"을 `Ord`, "정할 수 없는 쌍이 있을 수 있는 타입"을 `PartialOrd`로 나눕니다. `f64`는 `PartialOrd`만 구현합니다. 그래서 `Vec<f64>`에는 `sort()`를 부를 수 없고, 그 사실이 `NaN`을 어떻게 할지 정하라는 신호가 됩니다.
