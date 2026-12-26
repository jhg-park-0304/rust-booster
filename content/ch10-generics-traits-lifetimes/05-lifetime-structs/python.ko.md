Python 객체가 다른 객체를 가리키면 가리키는 동안 그 객체가 살아 있습니다. 그래서 "빌린 것을 담은 객체"와 "소유한 것을 담은 객체"를 구분할 일이 없습니다.

```python
class Excerpt:
    def __init__(self, part):
        self.part = part
```

`part`가 어디서 왔든 `Excerpt`는 그것을 원하는 만큼 들고 있을 수 있습니다. Rust의 `struct Excerpt<'a> { part: &'a str }`는 원본이 먼저 사라지면 안 되고, 그 조건이 `<'a>`로 타입에 적혀 있습니다.

Python이 이 문제를 피하는 방법이 하나 더 있습니다. **복사**입니다.

| 코드 | Python | Rust |
|---|---|---|
| 문자열의 앞 5글자 | `text[:5]`는 새 `str`을 만든다 | `&text[..5]`는 원본을 가리킨다. 복사가 없다 |
| list의 일부 | `xs[1:3]`은 새 list를 만든다 | `&xs[1..3]`은 원본을 가리킨다 |
| 결과와 원본의 관계 | 없다. 서로 상관없이 산다 | 결과는 원본보다 오래 살 수 없다 |

Python의 slice는 복사이므로 원본과 엮이지 않습니다. Rust의 slice는 빌림이라 빠르고, 대신 lifetime이 따라옵니다. Rust에서도 `text[..5].to_string()`으로 복사하면 Python과 같은 상황이 되고 lifetime이 사라집니다.

Python에서 복사 없이 일부를 보는 도구는 `memoryview`입니다. 여기서는 Rust와 같은 규칙이 **실행 중에** 나타납니다.

```python
b = bytearray(b"hello world")
v = memoryview(b)[0:5]
b.extend(b"!")     # BufferError: Existing exports of data: object cannot be re-sized
```

view가 살아 있는 동안에는 원본의 크기를 바꿀 수 없습니다. 8장에서 본 "reference를 들고 `push`하기"와 같은 이유입니다. Python은 그 줄이 실행될 때 예외를 내고, Rust는 컴파일하지 않습니다.

문자열 literal도 다릅니다. Python에서는 모든 문자열이 같은 종류의 객체입니다. Rust에서 literal은 `&'static str`이고, 실행 중에 만든 문자열은 owner가 있는 `String`입니다. 함수가 `&'static str`을 요구하면 실행 중에 만든 문자열은 넘길 수 없습니다.
