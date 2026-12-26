Python에는 "테스트가 볼 수 없는 것"이 없습니다. Rust에서는 테스트의 위치가 그것을 정합니다.

| | Python (pytest) | Rust |
|---|---|---|
| 테스트의 위치 | 보통 `tests/test_*.py`. 코드와 다른 파일 | unit test는 코드와 **같은 파일**, integration test는 `tests/` |
| private 항목 | `_helper`는 약속일 뿐이다. 테스트가 `from pricing import _helper`로 가져올 수 있다 | `tests/`에서는 컴파일 에러(E0603). unit test에서만 부를 수 있다 |
| 테스트 코드가 배포물에 들어가는가 | package 구성에 따라 다르다 | `#[cfg(test)]`와 `tests/`는 `cargo build`에 들어가지 않는다 |
| 나눠 쓰는 helper | `tests/conftest.py`. pytest가 알아서 읽는다 | `tests/common/mod.rs`. 쓰는 파일마다 `mod common;`을 적는다 |
| 실행 파일의 로직 | `if __name__ == "__main__":` 아래만 빼고 `import`할 수 있다 | `src/main.rs`의 항목은 `tests/`에서 `use`할 수 없다 |
| 실패가 나온 뒤 | 기본은 끝까지 실행한다. `-x`를 주면 첫 실패에서 멈춘다 | 기본은 실패한 대상에서 멈춘다. `--no-fail-fast`를 주면 끝까지 실행한다 |

Python에서 온 사람이 가장 낯설어하는 것은 unit test를 코드와 같은 파일에 쓰는 일입니다. 이유는 visibility입니다. 같은 파일의 `mod tests`만 private 함수를 볼 수 있습니다. Python에서는 어디에서든 `_helper`를 가져올 수 있으니 테스트를 따로 두어도 잃는 것이 없습니다.

거꾸로, Rust의 `tests/`는 Python에 없는 보장을 줍니다. 거기 있는 테스트가 컴파일된다는 것은 그 테스트가 공개 API만 썼다는 뜻입니다. Python에서는 테스트가 `_helper`에 기대고 있어도 실행 전에는 아무도 막지 않습니다.

마지막 줄의 기본값은 반대입니다. pytest에 익숙하면 `cargo test`의 실패 출력을 "실패한 것은 이것뿐"으로 읽기 쉽습니다. `cargo test`의 실패 출력은 "여기까지 실행했다"입니다.
