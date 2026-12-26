pytest를 써 봤다면 모양은 거의 같습니다. 테스트는 함수이고, 예외 없이 끝나면 통과합니다. Rust에서는 예외 자리에 panic이 들어갑니다.

```python
def test_adds_two_numbers():
    assert add(2, 3) == 5
```

```rust
#[test]
fn adds_two_numbers() {
    assert_eq!(add(2, 3), 5);
}
```

| | Python (pytest) | Rust |
|---|---|---|
| 테스트를 찾는 방법 | 이름이 `test_`로 시작하는 함수 | `#[test]`가 붙은 함수. 이름은 상관없다 |
| 통과의 뜻 | 예외 없이 끝났다 | panic 없이 끝났다 |
| 테스트를 두는 곳 | 보통 `test_*.py`라는 다른 파일 | 보통 같은 파일의 `#[cfg(test)] mod tests` |
| 비교가 틀렸을 때 | `assert a == b`만 써도 pytest가 두 값을 보여 준다 | 두 값을 보려면 `assert_eq!`를 쓴다. `assert!(a == b)`는 조건식만 보여 준다 |
| 비교하고 출력하려면 | 모든 객체에 `==`와 `repr`이 있다 | 타입에 `PartialEq`와 `Debug`가 있어야 컴파일된다 |
| 정수 뺄셈이 0 아래로 갈 때 | `200 - 300`은 `-100`이다 | `u32`에서는 debug 빌드가 panic한다. 테스트는 debug 빌드로 돈다 |
| 실수 비교 | `0.1 + 0.2 == 0.3`은 `False`. `pytest.approx`나 `math.isclose`를 쓴다 | 똑같이 `false`. 차이의 절댓값을 직접 비교한다 |

가장 큰 차이는 pytest의 `assert` 재작성입니다. pytest는 `assert a == b`를 읽어서 실패했을 때 `a`와 `b`의 값을 보여 주도록 바꿔 줍니다. Rust의 `assert!`는 그런 일을 하지 않습니다. 그래서 같은지 확인할 때는 처음부터 `assert_eq!`를 씁니다.

`unittest`의 `assertEqual(first, second)`도 Rust와 같습니다. 어느 인자가 기대한 값인지 정해져 있지 않습니다.

"`assert`가 없는 테스트는 통과한다"는 Python에서도 같습니다. 함수를 부르고 `print`만 하는 `test_` 함수는 pytest에서도 항상 통과합니다.
