## 한 줄 모델

**`env::var`는 `Result`를 돌려준다. `is_ok()`는 변수가 설정되어 있는지만 보고, 값은 보지 않는다.**

```rust
let ignore_case = env::var("IGNORE_CASE").is_ok();
```

| 실행 | `env::var("IGNORE_CASE")` | `.is_ok()` |
|---|---|---|
| `cargo run -- to poem.txt` | `Err(NotPresent)` | `false` |
| `IGNORE_CASE=1 cargo run -- to poem.txt` | `Ok("1")` | `true` |
| `IGNORE_CASE=0 cargo run -- to poem.txt` | `Ok("0")` | **`true`** |
| `IGNORE_CASE=false cargo run -- to poem.txt` | `Ok("false")` | **`true`** |
| `IGNORE_CASE= cargo run -- to poem.txt` | `Ok("")` | **`true`** |

Book은 "값은 상관없고 설정되어 있는지만 본다"고 정하고 이렇게 썼습니다. 그 결정을 모르는 사용자는 `IGNORE_CASE=0`으로 끌 수 있다고 생각합니다. 끄는 방법은 변수를 없애는 것뿐입니다.

## 대소문자를 무시하는 검색

```rust
pub fn search_case_insensitive<'a>(
    query: &str,
    contents: &'a str,
) -> Vec<&'a str> {
    let query = query.to_lowercase();
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.to_lowercase().contains(&query) {
            results.push(line);
        }
    }

    results
}
```

| 줄 | 읽는 법 |
|---|---|
| `let query = query.to_lowercase();` | `to_lowercase`는 **새 `String`을** 만든다. 같은 이름으로 가려서 아래에서는 소문자 `query`만 보인다 |
| `line.to_lowercase().contains(&query)` | 비교는 소문자끼리 한다. `query`가 이제 `String`이라서 `&`를 붙여 `&str`로 넘긴다 |
| `results.push(line)` | **원래의 `line`을** 넣는다. 결과는 파일에 적힌 대소문자 그대로 나온다 |

양쪽을 모두 소문자로 바꿔야 합니다. 한쪽만 바꾸면 검색어를 소문자로 줬을 때만 맞습니다.

## 설정은 `Config`에 모은다

```rust
pub struct Config {
    pub query: String,
    pub file_path: String,
    pub ignore_case: bool,
}
```

환경 변수는 `Config::build`에서 한 번 읽어 `ignore_case` 필드에 담습니다. `run`은 그 `bool`만 봅니다.

```rust
let results = if config.ignore_case {
    search_case_insensitive(&config.query, &contents)
} else {
    search(&config.query, &contents)
};
```

`search`와 `search_case_insensitive`는 환경 변수를 읽지 않습니다. 받은 인자만으로 결과가 정해지므로, 테스트가 환경 변수를 건드릴 필요가 없습니다.

## 환경 변수는 보이지 않는 입력이다

| | 명령줄 인자 | 환경 변수 |
|---|---|---|
| 어디에 적는가 | 실행할 때마다 명령에 | 명령 앞에 한 번, 또는 shell에 `export`로 |
| 명령만 보고 알 수 있는가 | 있다 | `export`해 둔 것은 **없다** |
| 얼마나 가는가 | 그 실행 한 번 | `export`하면 그 shell이 끝날 때까지 |

`IGNORE_CASE=1 cargo run ...`처럼 명령 앞에 적으면 그 실행에만 적용됩니다. `export IGNORE_CASE=1`은 그 뒤의 모든 실행에 적용되고, 명령에는 보이지 않습니다. 같은 명령이 어제와 다른 결과를 낸다면 환경을 봐야 합니다.

PowerShell에서는 `$Env:IGNORE_CASE=1; cargo run -- to poem.txt`처럼 두 명령으로 적고, 그 변수는 `Remove-Item Env:IGNORE_CASE`로 지울 때까지 남습니다.

## 리뷰어의 체크포인트

- **값을 보는가, 있는지만 보는가.** `is_ok()`는 `=0`과 `=false`도 켜진 것으로 본다. 의도한 것인지, 문서에 적혀 있는지 확인한다.
- **`env::var(...).unwrap()`.** 변수가 없는 것이 보통의 경우다. 설정하지 않은 사용자의 실행이 모두 panic한다.
- **환경 변수를 어디서 읽는가.** 시작할 때 한 번 읽어 `Config`에 담는다. library 함수 깊은 곳에서 읽으면 테스트할 수 없고, 무엇이 동작을 바꾸는지 찾기 어렵다.
- **양쪽을 같은 방식으로 바꾸는가.** 대소문자를 무시하려면 검색어와 줄 **둘 다** `to_lowercase`해야 한다.
- **인자와 환경 변수가 둘 다 있으면 어느 쪽이 이기는가.** 정해져 있지 않으면 물어본다.
