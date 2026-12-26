## 한 줄 모델

**프로그램이 받는 인자는 문자열 목록이다. 첫 칸은 프로그램 자신이고, 몇 칸인지는 실행하는 사람이 정한다.**

```text
$ cargo run -- needle haystack
```

| 칸 | 값 | 누가 정하는가 |
|---|---|---|
| `args[0]` | `target/debug/minigrep` | 운영체제. 프로그램을 실행한 경로 |
| `args[1]` | `needle` | 사용자 |
| `args[2]` | `haystack` | 사용자 |

`--` 앞은 cargo에게 주는 인자이고, 뒤는 만든 프로그램에게 주는 인자입니다.

## 인자를 읽는 코드

```rust
use std::env;

let args: Vec<String> = env::args().collect();
let query = &args[1];
let file_path = &args[2];
```

| 부분 | 읽는 법 |
|---|---|
| `env::args()` | 인자를 하나씩 내주는 iterator |
| `.collect()` | 그것을 collection으로 모은다. **무엇으로** 모을지는 `collect`가 정하지 못하므로 `Vec<String>`이라고 적어 줘야 한다 |
| `&args[1]` | 두 번째 칸을 빌린다. 그 칸이 없으면 **panic** |

인자에 대해 컴파일러가 아는 것은 "문자열 여러 개"가 전부입니다. 개수도 내용도 실행할 때 정해집니다.

- **개수.** 사용자가 인자를 빼먹으면 `args[2]`는 없는 칸입니다. 컴파일은 되고, 실행하면 panic합니다.
- **단어 나누기.** 인자를 나누는 것은 shell입니다. `"safe, fast"`처럼 따옴표로 묶으면 공백이 있어도 한 칸입니다.
- **타입.** `3`이라고 쳐도 받는 것은 `String`입니다. 숫자로 쓰려면 `parse`해야 하고, 그것도 실패할 수 있습니다.
- **Unicode.** `env::args()`는 Unicode로 읽을 수 없는 인자를 만나면 panic합니다. 그런 인자까지 받아야 하면 `env::args_os()`를 씁니다.

## 파일 읽기

```rust
use std::fs;

let contents = fs::read_to_string(file_path)
    .expect("Should have been able to read the file");
```

`fs::read_to_string`은 파일 전체를 `String` 하나로 읽어 `Result<String, io::Error>`로 돌려줍니다. 파일이 없거나 읽을 권한이 없으면 `Err`입니다.

**상대 경로는 프로그램을 실행한 directory에서 시작합니다.** 소스 파일이 있는 곳이 아닙니다. `cargo run`은 package의 최상위 directory에서 프로그램을 실행하므로, `poem.txt`는 `Cargo.toml` 옆의 파일을 가리킵니다. `src/` 안에 있는 파일은 `src/poem.txt`라고 적어야 열립니다.

## 실행 한 번이 남기는 세 가지

명령줄 프로그램의 실행 결과는 세 가지입니다. 이 장의 `Run?` 문제는 이 셋을 예측합니다.

| 남기는 것 | 무엇인가 | 누가 쓰는가 |
|---|---|---|
| stdout | 프로그램의 결과가 나가는 통로 | `println!` |
| stderr | 사람에게 알리는 말이 나가는 통로 | panic 메시지, `eprintln!`, `dbg!` |
| exit code | 끝나면서 남기는 0~255의 숫자 | 정상 종료는 `0`, panic은 `101` |

터미널에서는 stdout과 stderr가 같은 화면에 섞여 보입니다. 둘이 다른 통로라는 사실은 12.6에서 출력을 파일로 보낼 때 드러납니다.

panic하면 그 줄에서 프로그램이 끝납니다. 그 전에 `println!`으로 쓴 줄은 이미 stdout에 나가 있습니다.

```text
Searching for the                     ← stdout. panic 전에 출력되었다
In file poem.txt                      ← stdout

thread 'main' panicked at src/main.rs:14:10:        ← stderr
Should have been able to read the file: Os { code: 2, kind: NotFound, ... }
```

## 리뷰어의 체크포인트

- **`args[n]` 앞에 개수 확인이 있는가.** 없으면 인자를 빼먹은 사용자가 `index out of bounds`를 본다.
- **`args[0]`을 사용자 입력으로 쓰고 있지 않은가.** 첫 칸은 프로그램 경로다. 한 칸씩 밀려 읽는 실수가 흔하다.
- **파일 경로가 어디를 기준으로 하는가.** 소스 파일 옆의 파일을 상대 경로로 열면, 다른 directory에서 실행했을 때 찾지 못한다.
- **`expect`의 메시지가 누구에게 하는 말인가.** panic 메시지는 소스 위치와 함께 나온다. 파일 이름을 틀린 사용자에게 보여 줄 말은 아니다.
- **파일 전체를 메모리에 올려도 되는가.** `read_to_string`은 파일 크기만큼 메모리를 쓴다. 작은 도구에는 충분하다.
