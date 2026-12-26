Python에서는 어떤 `.py` 파일이든 `python 파일.py`로 실행할 수 있고, 같은 파일을 `import`할 수도 있습니다. Rust에서는 실행되는 것과 가져다 쓰는 것이 서로 다른 crate입니다.

| | Python | Rust |
|---|---|---|
| 프로그램의 시작점 | 실행한 파일의 첫 줄. 관례로 `if __name__ == "__main__":` | binary crate root의 `fn main` |
| 시작 파일을 정하는 것 | 실행하는 사람. 아무 파일이나 넘긴다 | Cargo. 정해진 자리나 `Cargo.toml`의 `path` |
| 실행도 되고 import도 되는 파일 | 흔하다 | 없다. binary crate와 library crate로 나눈다 |
| 컴파일 단위 | 파일. `import`될 때 하나씩 실행된다 | crate. 전체를 한 번에 컴파일한다 |
| 배포 단위 | `pyproject.toml`이 있는 프로젝트 | `Cargo.toml`이 있는 package |

Python 레포에서는 "어디서 시작하는가"가 README나 `[project.scripts]`를 봐야 알 수 있는 관례입니다. Rust 레포에서는 `Cargo.toml`과 정해진 자리만 보면 시작점이 하나로 정해집니다.

`main`이 없는 파일을 실행하면 Python은 아무 일도 하지 않고 끝납니다. Rust의 binary crate는 `main`이 없으면 컴파일되지 않습니다.
