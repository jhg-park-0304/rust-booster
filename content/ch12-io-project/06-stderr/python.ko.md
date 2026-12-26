통로는 운영체제의 것이라서 Python과 완전히 같습니다. 다른 것은 기본으로 어디에 쓰는가입니다.

| 하는 일 | Python | Rust |
|---|---|---|
| stdout에 쓰기 | `print(x)` | `println!("{x}")` |
| stderr에 쓰기 | `print(x, file=sys.stderr)` | `eprintln!("{x}")` |
| 실패로 끝내기 | `sys.exit(1)` | `process::exit(1)` |
| 처리하지 않은 실패 | traceback이 stderr로, exit code 1 | panic 메시지가 stderr로, exit code 101 |
| `logging`의 기본 출력 | stderr | (표준 library에 logging이 없다) |

**Python에서 이 실수가 덜 보이는 이유.** Python 프로그램은 실패를 대부분 exception으로 알립니다. 처리하지 않은 exception의 traceback은 저절로 stderr로 가고 exit code도 저절로 1이 됩니다. `logging`도 기본이 stderr입니다. 아무것도 신경 쓰지 않아도 맞게 됩니다.

Rust에서 `Result`를 직접 받아 메시지를 출력하기 시작하면 두 가지가 모두 손으로 하는 일이 됩니다. 어느 통로에 쓸지와 어떤 exit code로 끝낼지입니다. 가장 익숙한 매크로가 `println!`이라서 에러 메시지가 stdout으로 가기 쉽고, `process::exit(1)`을 빼먹으면 exit code는 0입니다. Python에서 `except Exception as e: print(e)`라고 쓴 것과 같은 코드가 됩니다. 그 코드도 메시지를 stdout에 쓰고 0으로 끝납니다.

**`sys.exit("message")`.** Python에서는 `sys.exit`에 문자열을 주면 그 문자열을 stderr에 쓰고 exit code 1로 끝납니다. Rust에서 가장 가까운 것은 `main`이 `Err`을 돌려주는 것인데, 메시지가 `Error: "message"`처럼 `Debug` 형식으로 나옵니다. 문장을 직접 정하려면 `eprintln!`과 `process::exit(1)`을 씁니다.
