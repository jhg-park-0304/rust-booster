`#[should_panic]`은 `pytest.raises`와 같은 자리에 있지만, 훨씬 덜 정밀합니다.

```python
def test_rejects_150():
    with pytest.raises(ValueError, match="at most 100"):
        percent(150)
```

```rust
#[test]
#[should_panic(expected = "at most 100")]
fn rejects_150() {
    percent(150);
}
```

| | Python (pytest) | Rust |
|---|---|---|
| 감싸는 범위 | `with` 블록 안의 줄만 | 테스트 함수 **전체** |
| 무엇으로 구별하나 | 예외의 **타입**, 그리고 원하면 메시지 | 타입이 없다. 메시지뿐이다 |
| 다른 종류의 실패가 났을 때 | `ValueError`를 기대했는데 `IndexError`가 나면 실패한다 | `expected`가 없으면 어떤 panic이든 통과한다 |
| 메시지 비교 | `match=`는 정규식 검색 | `expected =`는 그 글이 들어 있는지만 본다 |
| 예외가 나지 않았을 때 | 실패 (`DID NOT RAISE`) | 실패 (`test did not panic as expected`) |

Python에서는 `pytest.raises(ValueError)`만 써도 엉뚱한 실패를 걸러 냅니다. 예외에 타입이 있기 때문입니다. Rust의 panic에는 타입이 없어서, `#[should_panic]`만 쓰면 0으로 나누기든 index 에러든 모두 "기대한 panic"으로 칩니다. `expected`가 Python의 예외 타입이 하던 일을 대신합니다.

`with` 블록이 없다는 것도 차이입니다. `pytest.raises`는 준비 코드를 블록 밖에 둘 수 있지만, `#[should_panic]`은 함수 전체에 걸립니다. 준비 코드가 panic해도 통과합니다.

Python의 예외에 더 가까운 것은 9장의 `Result`입니다. 에러에 타입이 있고, 어떤 에러인지 값으로 비교할 수 있습니다.

```rust
assert_eq!(parse_port("0"), Err(String::from("port 0 is reserved")));
```

그래서 Rust에서는 복구할 수 있는 실패를 `Result`로 돌려주고, 테스트도 그 값을 비교합니다. `#[should_panic]`은 "이런 입력은 프로그램의 버그다"라고 정한 경우에 씁니다.

테스트가 `Result`를 돌려주는 것은 Python에 없는 모양입니다. Python 테스트는 예외를 그냥 밖으로 내보내면 실패합니다. Rust에서 그 역할을 하는 것이 `?`이고, `?`를 쓰려면 함수가 `Result`를 돌려줘야 합니다.
