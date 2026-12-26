## 한 줄 모델

**stdout에는 프로그램의 결과만 쓴다. 사람에게 하는 말은 stderr에 쓴다. 성공했는지는 exit code가 말한다.**

세 가지는 받는 쪽이 서로 다릅니다.

| 남기는 것 | 받는 쪽 | `>`와 `\|`가 가져가는가 |
|---|---|---|
| stdout | 파일, 다음 프로그램 | 가져간다 |
| stderr | 터미널 앞의 사람 | 가져가지 않는다. 화면에 남는다 |
| exit code | shell, script, CI | 해당 없음 |

```text
$ cargo run -- to poem.txt > output.txt
```

`>`는 **stdout만** 파일로 보냅니다. stderr는 그대로 터미널에 나옵니다. 그래서 에러 메시지를 `println!`으로 쓰면 화면에는 아무것도 보이지 않고, 메시지는 결과 파일 안에 들어갑니다.

## 누가 어디에 쓰는가

| 쓰는 것 | 통로 |
|---|---|
| `println!`, `print!` | stdout |
| `eprintln!`, `eprint!` | stderr |
| `dbg!` | stderr |
| panic 메시지 | stderr |
| `main`이 `Err`을 돌려줄 때 나오는 `Error: ...` | stderr |

고치는 것은 매크로 이름 하나입니다.

```rust
let config = Config::build(&args).unwrap_or_else(|err| {
    eprintln!("Problem parsing arguments: {err}");
    process::exit(1);
});

if let Err(e) = run(config) {
    eprintln!("Application error: {e}");
    process::exit(1);
}
```

에러를 알리는 코드가 `main`의 두 곳에 모여 있어서 고칠 곳도 두 곳뿐입니다. 12.3에서 구조를 바꾼 덕분입니다.

## 끝나는 방식과 exit code

| 끝나는 방식 | stderr | exit code |
|---|---|---|
| `main`이 끝까지 간다 | 쓴 것만 | 0 |
| `process::exit(n)` | 쓴 것만 | `n` |
| panic | panic 메시지 | 101 |
| `main`이 `Err(e)`를 돌려준다 | `Error: ` 뒤에 `e`의 `Debug` 형식 | 1 |

**메시지를 쓰는 것과 실패로 끝나는 것은 별개입니다.** `eprintln!`으로 에러를 알리고 `main`이 그대로 끝나면 exit code는 0입니다. 사람은 메시지를 보고 실패를 알지만, `&&`로 이어진 다음 명령과 CI는 exit code만 봅니다.

```text
$ minigrep to poem.txt > output.txt && upload output.txt
```

`minigrep`이 실패하고도 0으로 끝나면 `upload`는 빈 파일을 올립니다.

## stderr는 에러만의 통로가 아니다

진행 상황, 요약, 경고처럼 **결과가 아닌 모든 말**이 stderr로 갑니다. `Searching for to`나 `2 lines found` 같은 줄을 `println!`으로 쓰면 그 줄이 결과 파일에 섞이고, 출력을 받아 쓰는 다음 프로그램은 그것을 일치한 줄로 읽습니다. cargo가 `Compiling ...`과 `Finished ...`를 stderr에 쓰는 것도 같은 이유입니다.

## 리뷰어의 체크포인트

- **에러 메시지가 `println!`으로 나가지 않는가.** `Error`, `failed`, `could not` 같은 문장이 든 `println!`을 찾는다.
- **실패한 모든 경로가 0이 아닌 exit code로 끝나는가.** `eprintln!` 다음에 `process::exit(1)`이나 `return Err(...)`이 있는지 본다.
- **결과가 아닌 말이 stdout에 섞이지 않는가.** 진행 표시, 요약 줄, 디버그 출력.
- **결과가 stderr로 가고 있지 않은가.** 반대의 실수도 있다. 결과를 `eprintln!`으로 쓰면 `>`로 받은 파일이 비어 있다.
- **`main`이 `Result`를 돌려준다면 메시지 모양이 괜찮은가.** `Error: "not enough arguments"`처럼 `Debug` 형식으로 나온다.
