Python에서는 이 단원이 하는 일을 대부분 `argparse`가 대신 합니다. `argparse`가 무엇을 해 주고 있었는지를 하나씩 손으로 적는 것이 이 단원입니다.

| 하는 일 | Python | Rust (이 단원) |
|---|---|---|
| 설정 값을 묶기 | `@dataclass class Config`, 또는 `argparse.Namespace` | `struct Config` |
| 인자가 모자랄 때 | `argparse`가 usage와 에러를 출력하고 exit code **2**로 끝낸다 | `Config::build`가 `Err`을 돌려주고 `main`이 메시지를 출력한 뒤 `process::exit(1)` |
| 실패를 알리는 방법 | `raise ValueError("not enough arguments")` | `return Err("not enough arguments")` |
| 실패를 받는 방법 | `try: ... except ValueError as err:` | `.unwrap_or_else(\|err\| { ... })` |
| 프로그램을 끝내기 | `sys.exit(1)` | `process::exit(1)` |

**실패할 수 있다는 사실이 보이는 자리.** `def build(args) -> Config`는 `ValueError`를 낼 수 있어도 signature에 그 사실이 없습니다. 부르는 쪽은 문서나 본문을 읽어야 압니다. `fn build(args: &[String]) -> Result<Config, &'static str>`은 signature가 "실패할 수 있고, 실패하면 문자열을 준다"고 말합니다. 부르는 쪽은 `Result`를 풀지 않고는 `Config`를 쓸 수 없습니다.

**처리하지 않았을 때.** Python에서 `except`를 쓰지 않으면 exception이 `main` 밖으로 나가 traceback과 함께 끝납니다. 사용자의 실수에 traceback을 보여 주는 프로그램이 됩니다. Rust에서 같은 자리에 `.unwrap()`을 쓰면 panic 메시지를 보여 주는 프로그램이 됩니다. 둘은 같은 실수이고, 고치는 방향도 같습니다. 잡아서 사용자가 읽을 말로 바꿉니다.

**`sys.exit`와 `process::exit`.** `sys.exit`는 `SystemExit` exception을 던지므로 `finally`가 실행됩니다. `process::exit`는 그 자리에서 프로세스를 끝냅니다. 아직 정리되지 않은 값의 `drop`은 실행되지 않습니다. `main`의 맨 위에서 부르는 한 문제가 없습니다.
