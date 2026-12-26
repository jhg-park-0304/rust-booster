## 한 줄 모델

**인자를 읽는 함수는 실패를 `Result`로 돌려주고, 그 실패를 사용자에게 어떻게 알릴지는 `main`이 정한다.**

12.2까지의 `main`은 인자를 읽고, 파일을 읽고, 출력까지 혼자 합니다. Book은 이 `main`에서 네 가지 문제를 짚습니다.

| 문제 | 고치는 방법 |
|---|---|
| `main`이 여러 일을 한다 | 일마다 함수로 나눈다 |
| `query`, `file_path` 같은 설정 값이 다른 변수와 섞여 있다 | struct 하나로 묶는다 |
| 에러 메시지가 원인을 말해 주지 않는다 | 실패한 이유를 담아 돌려준다 |
| 에러 처리가 여기저기 흩어져 있다 | 한 곳에서 처리한다 |

이 단원은 앞의 셋을 다룹니다. 넷째는 다음 단원입니다.

## 네 걸음

같은 코드가 네 번 바뀝니다. 걸음마다 한 가지만 달라집니다.

| 걸음 | 모양 | 달라진 것 |
|---|---|---|
| 1 | `fn parse_config(args: &[String]) -> (&str, &str)` | 인자 읽기가 `main` 밖으로 나왔다 |
| 2 | `fn parse_config(args: &[String]) -> Config` | 두 값에 이름이 붙었다. `Config`가 값을 소유한다 |
| 3 | `Config::new(args: &[String]) -> Config` | `Config`를 만드는 함수가 `Config`에 속한다 |
| 4 | `Config::build(args: &[String]) -> Result<Config, &'static str>` | 실패를 값으로 돌려준다 |

```rust
struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        Ok(Config { query, file_path })
    }
}
```

**`new`가 아니라 `build`인 이유.** 관례상 `new`는 실패하지 않는 함수의 이름입니다. 실패할 수 있는 생성 함수에 `new`라는 이름을 붙이면 부르는 쪽이 `Result`를 기대하지 않습니다.

## `clone`을 쓴 이유

`Config`는 `String`을 소유합니다. `args`는 빌린 slice이므로 그 안의 `String`을 꺼내 가져갈 수 없습니다. 방법은 둘입니다.

| 방법 | 치르는 값 |
|---|---|
| `args[1].clone()` | 문자열 둘을 한 번 복사한다 |
| `Config`가 `&str`을 들고 있게 한다 | `Config<'a>`가 되고 lifetime이 코드 전체로 퍼진다 |

Book은 `clone`을 고릅니다. 프로그램이 시작할 때 짧은 문자열 둘을 한 번 복사하는 비용이고, 그 대가로 코드가 단순해집니다. `clone`이 언제나 나쁜 선택은 아닙니다. 13장에서 iterator를 배우면 복사 없이 같은 일을 하게 됩니다.

## 실패를 알리는 쪽

```rust
let config = Config::build(&args).unwrap_or_else(|err| {
    println!("Problem parsing arguments: {err}");
    process::exit(1);
});
```

| 부분 | 읽는 법 |
|---|---|
| `unwrap_or_else(...)` | `Ok`이면 안의 값을 꺼낸다. `Err`이면 안의 에러를 closure에 넘겨 실행한다 |
| `\|err\| { ... }` | closure. `Err` 안의 `"not enough arguments"`가 `err`로 들어온다 |
| `process::exit(1)` | 프로그램을 그 자리에서 exit code 1로 끝낸다. 돌아오지 않는다 |

closure는 `Config`를 돌려줘야 하는데 돌려주는 값이 없습니다. 그래도 컴파일되는 이유는 `process::exit`가 돌아오지 않는 함수이기 때문입니다. 돌아오지 않는 식은 어떤 타입 자리에도 맞습니다.

## 인자가 모자랄 때, 세 가지 끝

| 코드 | 사용자가 보는 것 | exit code |
|---|---|---|
| `&args[2]` | `index out of bounds: the len is 2 but the index is 2` | 101 |
| `panic!("not enough arguments")` | `thread 'main' panicked at src/main.rs:20:13:` 다음 줄에 `not enough arguments` | 101 |
| `Err("not enough arguments")`와 `process::exit(1)` | `Problem parsing arguments: not enough arguments` | 1 |

panic은 **프로그래머에게** 하는 말입니다. 소스 위치와 backtrace 안내가 붙고, 코드에 버그가 있다는 뜻으로 읽힙니다. 인자를 빼먹는 것은 버그가 아니라 사용자가 할 수 있는 실수입니다. 그래서 `Result`로 돌려주고, 사용자가 읽을 말로 알리고, 실패를 뜻하는 exit code로 끝냅니다.

## 리뷰어의 체크포인트

- **확인하는 개수가 읽는 칸과 맞는가.** `args[2]`를 읽으려면 `args.len() < 3`을 걸러야 한다. `args[0]`을 빼먹고 세면 한 칸이 모자란다.
- **사용자가 할 수 있는 실수에 panic하고 있지 않은가.** `panic!`, `unwrap`, `expect`, 확인 없는 인덱싱을 찾는다.
- **실패한 뒤의 exit code가 0이 아닌가.** 메시지만 출력하고 `main`이 그대로 끝나면 exit code는 0이다.
- **`new`라는 이름의 함수가 실패할 수 있는가.** 그렇다면 `Result`를 돌려주고 이름을 바꾼다.
- **`clone`을 지적하기 전에 값을 본다.** 시작할 때 한 번 하는 짧은 문자열 복사는 고칠 대상이 아니다.
