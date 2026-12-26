`sys.argv`와 `open`에 하나씩 대응합니다. 다른 점은 실패했을 때 보이는 것과 끝나는 방식입니다.

| 하려는 일 | Python | Rust |
|---|---|---|
| 인자 목록 | `sys.argv`. 처음부터 `list[str]` | `env::args().collect()`. 모을 타입 `Vec<String>`을 적어야 한다 |
| 첫 칸 | `sys.argv[0]`은 스크립트 경로 | `args[0]`은 실행 파일 경로 |
| 없는 칸 읽기 | `IndexError`, traceback, exit code 1 | panic, exit code **101** |
| 인자를 숫자로 | `int(sys.argv[1])`. 실패하면 `ValueError` | `args[1].parse::<u32>()`. `Result`를 돌려준다 |
| 파일 전체 읽기 | `open(path).read()`. 실패하면 `FileNotFoundError` | `fs::read_to_string(path)`. `Result`를 돌려준다 |
| 상대 경로의 기준 | 실행한 directory | 실행한 directory |

**실패가 드러나는 자리.** Python에서 `open(path).read()`는 실패하면 exception이 저절로 위로 올라갑니다. 아무것도 적지 않아도 프로그램이 멈춥니다. Rust의 `read_to_string`은 `Result`를 돌려주고, 그것을 어떻게 할지를 코드에 적어야 합니다. `.expect(...)`는 "실패하면 여기서 panic한다"고 적은 것입니다. 그 선택이 코드에 보이므로 리뷰어는 그 자리를 짚을 수 있습니다.

**exit code.** 처리하지 않은 exception으로 끝난 Python 프로그램의 exit code는 1입니다. Rust의 panic은 101입니다. 둘 다 0이 아니므로 shell과 CI는 실패로 봅니다.

**상대 경로.** Python도 실행한 directory가 기준입니다. 스크립트 옆의 파일을 열려고 `Path(__file__).parent / "poem.txt"`를 쓰던 습관이 있다면, Rust에서도 같은 문제를 같은 이유로 만납니다.
