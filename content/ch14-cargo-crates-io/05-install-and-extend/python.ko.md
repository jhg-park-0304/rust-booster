Python에서 같은 구분을 이미 하고 있습니다.

| 하려는 일 | Python | Rust |
|---|---|---|
| 내 코드가 쓸 library를 더한다 | `pip install requests`, `uv add requests` | `cargo add rand`, `[dependencies]` |
| 명령줄 도구를 내 컴퓨터에 설치한다 | `pipx install ruff`, `uv tool install ruff` | `cargo install ripgrep` |
| 설치된 도구가 놓이는 곳 | `~/.local/bin` | `~/.cargo/bin` |
| 도구에 subcommand를 더한다 | `git-foo`를 `$PATH`에 두면 `git foo` | `cargo-foo`를 `$PATH`에 두면 `cargo foo` |

`cargo install`은 `pipx install`에 해당합니다. 프로젝트의 dependency를 바꾸지 않고, 내 컴퓨터에 프로그램 하나를 놓습니다. `pip install`처럼 두 가지 일을 한 명령이 하지 않으므로 헷갈릴 일이 적습니다.

**받는 것이 다릅니다.** `pipx install`은 Python 소스(또는 wheel)를 받아 가상 환경에 넣고, 실행할 때마다 Python interpreter가 그것을 읽습니다. 그 컴퓨터에 Python이 있어야 합니다. `cargo install`은 소스를 받아 **설치하는 순간에 컴파일**해서 기계어 실행 파일 하나를 만듭니다. 그래서 설치에 시간이 걸리고 Rust toolchain이 필요하지만, 만들어진 파일은 Rust 없이도 실행됩니다.

**그 컴파일이 release라는 점이 Python에는 없는 함정입니다.** Python 도구는 개발할 때 실행한 것과 사용자가 설치해 실행하는 것이 같은 코드를 같은 방식으로 실행합니다. Rust 도구는 개발 중에는 dev로, 설치될 때는 release로 빌드됩니다. 개발 중에 본 `debug_assert!`의 panic과 overflow의 panic은 설치된 프로그램에 없습니다.

**subcommand 방식은 git과 같습니다.** `git-foo`라는 실행 파일이 `$PATH`에 있으면 `git foo`가 동작하는 것을 본 적이 있을 것입니다. cargo도 같은 관례를 씁니다. 차이는 넘겨받는 인자입니다. cargo는 subcommand 이름을 첫 인자로 함께 넘기므로 `cargo-foo`는 그것을 건너뛰어야 합니다.

**entry point를 따로 적지 않습니다.** Python package가 명령을 제공하려면 `pyproject.toml`의 `[project.scripts]`에 이름과 함수를 적습니다. Rust에서는 `src/main.rs`가 있으면 그것이 binary target이고, package 이름이 명령 이름이 됩니다.
