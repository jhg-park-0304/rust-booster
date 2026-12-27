Python의 docstring과 `doctest`를 알고 있다면 절반은 아는 것입니다. 다른 절반이 실수를 만듭니다.

| | Python | Rust |
|---|---|---|
| 문서를 쓰는 곳 | 함수 본문의 **첫 문장**. `"""..."""` | 함수의 **위**. `///` |
| module, crate 전체의 문서 | 파일 맨 위의 `"""..."""` | 파일 맨 위의 `//!` |
| 형식 | 정해진 것이 없다. reST, Google style, NumPy style | Markdown |
| 문서 만들기 | Sphinx 같은 별도 도구 | `cargo doc`. 기본으로 들어 있다 |
| 실행 중에 읽기 | `help(f)`, `f.__doc__` | 없다. 문서는 컴파일할 때만 쓰인다 |
| 예제를 테스트로 | `doctest`. 따로 켜야 한다 | `cargo test`가 **언제나** 실행한다 |

**자리가 다릅니다.** Python의 docstring은 `def` 줄 아래, 본문 안에 씁니다. Rust에서 같은 자리에 `///`를 쓰면 컴파일되지 않습니다. `///`는 뒤에 오는 것에 붙는 attribute이고, 본문의 첫 식에는 attribute를 붙일 수 없기 때문입니다. Python에서 온 사람이 가장 먼저 하는 실수입니다.

```python
def with_tax(price, percent):
    """Adds percent percent tax to price."""
    return price + price * percent // 100
```

```rust
/// Adds `percent` percent tax to `price`.
fn with_tax(price: u32, percent: u32) -> u32 {
    price + price * percent / 100
}
```

**Python의 doctest는 출력을 비교하고, Rust의 doc test는 프로그램을 실행합니다.**

```python
def with_tax(price, percent):
    """
    >>> with_tax(1000, 10)
    1100
    """
```

Python의 doctest는 `>>>` 뒤의 식을 실행해서 **출력된 글자**가 다음 줄과 같은지 봅니다. Rust의 예제는 평범한 Rust 코드이고, `assert_eq!`가 panic하지 않고 끝까지 실행되면 통과입니다. 그래서 Rust의 예제는 사용자가 그대로 복사해서 쓸 수 있는 코드가 됩니다.

**기본값이 다릅니다.** Python에서는 `python -m doctest`를 실행하거나 pytest에 `--doctest-modules`를 줘야 docstring의 예제가 실행됩니다. 켜지 않은 프로젝트의 예제는 틀려도 아무도 모릅니다. Rust에서는 `cargo test`가 기본으로 실행하므로, 예제를 끄려면 `ignore`나 `no_run`을 **일부러 적어야** 합니다. 리뷰에서 그 단어가 눈에 띄는 이유입니다.

**바깥에서 본다는 점도 다릅니다.** Python의 doctest는 그 module 안에서 실행되므로 `_private` 함수도 부를 수 있습니다. Rust의 doc test는 crate 밖에서 컴파일되므로 `pub`인 것만, crate 이름을 붙인 경로로 부를 수 있습니다.
