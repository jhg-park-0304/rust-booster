같은 함수를 Python으로 쓰면 한 줄입니다. 다른 점은 돌려주는 값이 무엇을 붙잡고 있는가입니다.

```python
def search(query: str, contents: str) -> list[str]:
    return [line for line in contents.splitlines() if query in line]
```

| 하는 일 | Python | Rust |
|---|---|---|
| 줄 나누기 | `contents.splitlines()`. 줄마다 **새 문자열**을 만든다 | `contents.lines()`. `contents` 안을 가리키는 `&str`을 준다 |
| 포함 여부 | `query in line` | `line.contains(query)` |
| 결과 | `list[str]`. 각 줄이 독립된 객체 | `Vec<&'a str>`. `contents`를 빌린 참조 |
| 결과를 쓰는 동안 `contents` | 없어도 된다 | **살아 있어야 한다** |
| 테스트 | `pytest`, 별도의 `test_*.py` | `cargo test`, 같은 파일의 `#[cfg(test)] mod tests` |

**signature가 말해 주는 것.** Python의 `-> list[str]`은 결과가 `contents`와 어떤 관계인지 말하지 않습니다. `splitlines`는 복사본을 만들기 때문에 말할 필요도 없습니다. Rust의 `search`는 복사하지 않습니다. 그 대신 "결과는 `contents`를 빌린다"는 사실을 `'a`로 signature에 적어야 합니다. 그 한 글자를 읽으면 `query`는 호출이 끝난 뒤 버려도 되고 `contents`는 안 된다는 것을 본문을 보지 않고도 알 수 있습니다.

**red, green, refactor.** TDD의 순서는 언어와 상관없이 같습니다. Rust에서 하나 더 생기는 단계는 컴파일입니다. pytest에서는 아직 없는 함수를 부르는 테스트도 실행되어 `NameError`로 실패합니다. Rust에서는 컴파일 에러가 나고, **모든** 테스트가 실행되지 않습니다. 그래서 Book은 먼저 `unimplemented!()`나 빈 `vec![]`를 돌려주는 함수를 만들어 컴파일되게 한 다음 테스트가 실패하는 것을 봅니다.
