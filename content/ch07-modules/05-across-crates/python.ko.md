Python에서는 설치된 것이면 무엇이든 `import`할 수 있습니다. Rust에서는 자기 `Cargo.toml`에 적은 crate만 이름으로 부를 수 있습니다.

| | Python | Rust |
|---|---|---|
| 설치 이름과 코드의 이름 | 규칙이 없다. `pip install scikit-learn` 뒤에 `import sklearn` | `-`가 `_`로 바뀔 뿐이다. `grep-matcher`는 `grep_matcher` |
| 실행 파일 | `__main__.py`나 `[project.scripts]`의 함수. 같은 package의 module이다 | binary crate. library와 **다른 crate**다 |
| 실행 쪽에서 library 쓰기 | `from mypkg import config` | `use mypkg::config;` |
| 쓸 수 있는 dependency | 환경에 설치된 전부. dependency의 dependency도 `import`된다 | 자기 `Cargo.toml`에 직접 적은 것만 |
| 한 레포의 여러 package | 각자 `pip install -e`로 설치 | workspace와 `path` dependency |

Python에서 `import requests`가 되는 이유가 "내가 적어서"인지 "다른 library가 끌고 와서"인지는 코드만 봐서는 알 수 없습니다. 그 library가 `requests`를 버리면 내 코드가 깨집니다. Rust에서는 이런 일이 컴파일 단계에서 막힙니다. 코드에 crate 이름이 나오면 그 package의 `Cargo.toml`에 반드시 그 줄이 있습니다.

실행 파일과 library의 관계도 다릅니다. Python의 `__main__.py`는 package 안의 module이라 `_private` 함수까지 쓸 수 있습니다. Rust의 실행 파일 crate는 같은 레포에 있어도 library의 바깥 사용자입니다. `pub`인 것만 쓸 수 있고, `crate::`가 가리키는 곳도 다릅니다.
