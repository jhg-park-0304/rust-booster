Python에는 lifetime이 없습니다. 필요가 없기 때문입니다. Python에서는 reference가 값을 살려 둡니다. 어떤 이름이든 그 객체를 가리키는 동안에는 객체가 사라지지 않으므로, 사라진 값을 가리키는 reference는 생길 수 없습니다.

| | Python | Rust |
|---|---|---|
| 값이 사라지는 때 | 그 값을 가리키는 것이 하나도 없을 때 | owner의 scope가 끝날 때 |
| reference가 값보다 오래 살 수 있는가 | 없다. reference가 값을 살려 둔다 | 없다. 컴파일되지 않는다 |
| 그것을 보장하는 것 | 실행 중의 reference count와 GC | 컴파일할 때의 검사 |
| 함수가 인자 중 하나를 돌려줄 때 | 시그니처에 아무 표시가 없다 | `'a`가 어느 인자에서 왔는지 말한다 |
| 실행 중 비용 | 객체마다 count를 세고 관리한다 | 없다 |

Rust는 reference가 값을 살려 두지 않습니다. 값은 owner가 정한 때에 사라지고, reference는 그 전까지만 써야 합니다. 그 "전까지"를 함수 너머로 전달하는 표기가 lifetime입니다.

Python에서 같은 정보가 없어서 생기는 일이 있습니다.

```python
def longest(x, y):
    return x if len(x) > len(y) else y

a = [1, 2, 3]
b = [4]
w = longest(a, b)
a.append(9)
print(w)        # [1, 2, 3, 9]
```

`w`는 `a`와 같은 list입니다. `longest`가 새 list를 만들어 주는지, 인자 중 하나를 그대로 돌려주는지는 시그니처에 없고 본문을 읽어야 압니다. `a`를 바꾸자 `w`도 바뀌었습니다.

Rust의 `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str`는 "결과는 `x`나 `y`를 빌린 것"이라고 시그니처에 적혀 있습니다. 그래서 `w`를 쓰는 동안 `a`와 `b`를 바꾸는 코드는 컴파일되지 않습니다. 새 값을 만들어 돌려주는 함수는 `-> String`이라고 적혀 있고, 그 결과는 원본과 상관없습니다.

lifetime을 읽을 때 Python에서 하던 질문 하나를 그대로 씁니다. "이 함수가 돌려준 것은 내가 넘긴 것과 같은 것인가, 새로 만든 것인가." Rust에서는 그 답이 시그니처에 있습니다.
