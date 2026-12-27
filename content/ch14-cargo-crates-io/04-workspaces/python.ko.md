Python에도 한 저장소에 여러 package를 두는 방식이 있고, uv 같은 도구는 그것을 workspace라고 부르며 lock 파일 하나를 함께 씁니다. 묶는다는 생각은 같습니다. 차이는 **묶인 것들 사이의 벽**에 있습니다.

| | Python | Rust |
|---|---|---|
| 선언하지 않은 package를 import | 설치되어 있으면 **된다** | 컴파일 에러 (`E0433`) |
| dependency의 dependency를 import | **된다** | 컴파일 에러 |
| 내부용 이름을 다른 package에서 쓰기 | `_name`도 import된다 | `pub`이 아니면 컴파일 에러 |
| 상대 경로로 여는 파일 | 실행한 폴더에서 찾는다 | 실행한 폴더에서 찾는다 |

**Python의 import는 "설치되어 있는가"만 봅니다.** `pyproject.toml`의 `dependencies`에 `requests`만 적었어도 `import urllib3`은 동작합니다. `requests`가 `urllib3`을 데려왔고, 같은 환경에 설치되어 있기 때문입니다. 그러다 `requests`가 다른 library로 갈아타는 날 여러분의 코드가 `ModuleNotFoundError`로 깨집니다. 선언과 실제 사용이 어긋나 있었는데 아무도 알려 주지 않았습니다.

Rust에서는 그 어긋남이 생길 수 없습니다. crate는 **자기 `Cargo.toml`에 직접 적은 것만** 이름으로 부를 수 있습니다. `add_two`가 `add_one`을 쓰고 있어도 `adder`가 `add_one`을 부르려면 `adder/Cargo.toml`에 적어야 합니다. 그래서 `[dependencies]`를 읽으면 그 crate가 무엇에 기대는지가 빠짐없이 나옵니다.

**`pub(crate)`에 해당하는 것이 Python에는 없습니다.** 한 저장소의 Python package들은 서로의 `_helper`를 마음대로 import할 수 있고, 그렇게 얽힌 뒤에는 package를 떼어 내기가 어려워집니다. Rust에서는 crate로 나누는 순간 `pub`이 아닌 것이 전부 막히므로, 나눌 수 있는 구조인지가 컴파일에서 바로 드러납니다.

**같은 점도 있습니다.** `open("number.txt")`가 어디를 보는지는 Python에서도 스크립트의 위치가 아니라 **실행한 폴더**가 정합니다. `python pkg/main.py`와 `cd pkg && python main.py`가 다르게 동작하는 것을 겪어 보았다면, `cargo run -p adder`를 workspace 맨 위에서 실행할 때 일어나는 일도 같은 일입니다.
