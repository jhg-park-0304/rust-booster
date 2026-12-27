Python package를 PyPI에 올려 본 적이 있다면 대응하는 것이 거의 다 있습니다.

| | Python | Rust |
|---|---|---|
| package 설정 | `pyproject.toml`의 `[project]` | `Cargo.toml`의 `[package]` |
| 저장소 | PyPI | crates.io |
| 올리기 | `twine upload`, `uv publish` | `cargo publish` |
| 짧은 경로 만들기 | `__init__.py`에서 `from .kinds import PrimaryColor` | root에서 `pub use self::kinds::PrimaryColor;` |
| 공개 목록 | `__all__` (관례) | `pub` (컴파일러가 지킨다) |
| 내부용 표시 | `_name` (관례) | private, `pub(crate)` (컴파일러가 지킨다) |

**re-export는 같은 생각입니다.** `art/__init__.py`에 `from .kinds import PrimaryColor`를 써 두면 사용자가 `from art import PrimaryColor`라고 쓸 수 있습니다. `pub use`가 하는 일과 같고, 두 경로가 같은 객체를 가리킨다는 점도 같습니다.

**차이는 닫을 수 있는가입니다.** Python에서는 `__init__.py`에 무엇을 내놓든 사용자가 `from art.kinds import PrimaryColor`나 `from art._internal import helper`라고 쓰는 것을 막을 수 없습니다. 밑줄은 부탁입니다. 그래서 Python library는 내부를 고칠 때마다 "누가 이걸 직접 import하고 있지 않을까"를 걱정합니다. Rust에서는 module을 private으로 두면 그 경로가 컴파일 에러가 됩니다. 밖에서 쓸 수 있는 것은 `pub`으로 내놓은 것이 전부이고, 그 목록을 코드에서 읽을 수 있습니다.

**깨진 것을 언제 아는가도 다릅니다.** Python library가 함수의 parameter를 바꾸면, 사용자는 그 줄이 **실행될 때** `TypeError`를 만납니다. 테스트가 그 줄을 지나가지 않으면 운영에서 만납니다. Rust에서는 dependency를 올린 뒤 처음 빌드할 때 컴파일 에러로 전부 드러납니다.

**version 표기를 읽는 법이 다릅니다.** 이것은 조심해야 합니다.

| 적은 것 | 뜻 |
|---|---|
| pip: `art==0.1.0` | 정확히 0.1.0 |
| pip: `art>=0.1.0` | 0.1.0 이상이면 무엇이든. 9.0.0도 |
| pip: `art~=0.1.0` | 0.1.0 이상, 0.2.0 미만 |
| Cargo: `art = "0.1.0"` | **0.1.0과 호환되는 version.** 0.1.0 이상, 0.2.0 미만 |

Cargo의 `"0.1.0"`은 고정이 아닙니다. pip의 `~=`에 가깝습니다. 그래서 Rust 생태계에서는 library 작성자가 Semantic Versioning을 지키는 것이 Python에서보다 더 직접적으로 사용자의 빌드에 영향을 줍니다. 실제로 어느 version이 쓰였는지는 `Cargo.lock`에 적힙니다.

**지울 수 없다는 점은 비슷합니다.** PyPI도 같은 version의 파일을 다시 올릴 수 없고, PyPI에도 yank가 있습니다. 올린 것에 비밀이 들어 있었다면 두 곳 모두에서 답은 같습니다. 내려받은 사람이 이미 있다고 보고 그 비밀을 새로 발급합니다.
