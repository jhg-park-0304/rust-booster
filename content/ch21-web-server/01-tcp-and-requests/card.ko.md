## 한 줄 모델

**웹 server는 "연결을 하나 받고, 거기서 글자를 읽고, 거기에 글자를 쓰는" 일을 되풀이하는 프로그램이다. 연결은 파일처럼 읽고 쓰지만, 파일과 달리 끝이 어디인지는 상대가 정한다.**

```rust
use std::io::{BufRead, BufReader};
use std::net::{TcpListener, TcpStream};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();   // 이 주소로 오는 연결을 받겠다

    for stream in listener.incoming() {        // 연결이 올 때까지 기다렸다가 하나씩 준다. 끝나지 않는다
        handle_connection(stream.unwrap());    // 연결 하나를 처리한다
    }                                          // stream이 drop되면 연결이 닫힌다
}

fn handle_connection(stream: TcpStream) {
    let request: Vec<String> = BufReader::new(&stream)
        .lines()
        .map(|line| line.unwrap())
        .take_while(|line| !line.is_empty())   // 빈 줄까지만
        .collect();

    println!("{request:#?}");
}
```

이 장은 Book의 마지막 프로젝트입니다. crate 없이 표준 라이브러리만으로 웹 server를 만듭니다. 실무에서 쓸 server를 이렇게 만들지는 않습니다. 프레임워크가 감춘 자리에서 어떤 일이 벌어지고, 어디에서 멈추고, 어디에서 죽는지를 보는 것이 목적입니다.

## 두 약속: TCP와 HTTP

| | 맡는 일 | Rust에서 |
|---|---|---|
| TCP | 바이트를 순서대로, 빠짐없이 나른다. 내용의 뜻은 모른다 | `TcpListener`, `TcpStream` |
| HTTP | 그 바이트가 무슨 뜻인지 정한다 | 표준 라이브러리에 없다. 직접 읽거나 crate를 쓴다 |

HTTP 요청은 이런 글자입니다. 줄바꿈은 `\r\n`입니다.

```text
GET /about HTTP/1.1          request line: method, 경로, 버전
Host: 127.0.0.1:7878         header가 여러 줄
Accept: text/html
                             빈 줄: header가 끝났다
(body)                       있으면 여기. GET에는 보통 없다
```

## 기다리는 곳이 어디인지

네트워크 코드에서 가장 먼저 볼 것은 "이 줄은 무엇이 와야 넘어가는가"입니다.

| 호출 | 무엇을 기다리는가 |
|---|---|
| `TcpListener::bind` | 기다리지 않는다. port를 잡지 못하면 `Err` |
| `listener.accept()`, `incoming()`의 `next` | 새 연결 하나 |
| `lines().next()` | 줄바꿈까지, 또는 연결이 닫히기까지 |
| `read(&mut buf)` | 1바이트라도 올 때까지. **buf를 다 채운다는 보장이 없다** |
| `read_to_string`, `read_to_end` | **상대가 연결을 닫을 때까지** |
| `write_all` | 운영체제의 buffer에 자리가 날 때까지. 보통은 바로 끝난다 |

브라우저는 요청을 보낸 뒤 응답을 받으려고 연결을 열어 둡니다. 그래서 `read_to_string`으로 요청을 읽는 server는 멈춥니다. 요청의 끝은 HTTP가 알려 줍니다. header는 빈 줄에서, body는 `Content-Length`만큼에서 끝납니다.

## 연결의 소유자

`TcpStream`은 `Drop`이 있는 값입니다. **drop되면 연결이 닫힙니다.** `handle_connection`이 `stream`을 값으로 받으면, 함수가 끝날 때 연결이 닫히고 브라우저는 "응답이 다 왔다"를 압니다.

읽기와 쓰기를 모두 하려면 읽는 쪽에 빌려줍니다.

| 코드 | 결과 |
|---|---|
| `BufReader::new(stream)` | `stream`이 move된다. 뒤에서 쓸 수 없다 |
| `BufReader::new(&stream)` | 빌려준다. `Read`는 `&TcpStream`에도 구현되어 있다 |

## 실패는 누구의 것인가

| 실패 | 누가 정하는가 | 다루는 법 |
|---|---|---|
| `bind`가 port를 잡지 못했다 | 실행 환경 | 메시지를 남기고 끝낸다 |
| 요청이 한 줄도 오지 않았다 | 상대 | 그 연결만 넘어간다 |
| 읽는 중에 끊겼다, UTF-8이 아니다 | 상대 | 그 연결만 넘어간다 |

Book의 코드는 짧게 보이려고 모든 곳에 `unwrap()`을 씁니다. thread가 하나인 server에서 그것은 "이상한 연결 하나가 오면 server가 끝난다"는 뜻입니다. 이 장의 문제들은 그 자리를 하나씩 봅니다.

## 직접 해 보기

위 코드를 `cargo new hello`로 만든 프로젝트의 `src/main.rs`에 넣고 `cargo run`한 뒤, 브라우저로 `http://127.0.0.1:7878`을 엽니다. 아직 응답을 쓰지 않으므로 브라우저는 에러를 보여 주고, terminal에는 브라우저가 보낸 요청이 나옵니다. 새로 고침 한 번에 요청이 여러 개 나오기도 합니다. 브라우저가 아이콘(`/favicon.ico`)을 따로 요청하거나 다시 시도하기 때문입니다. 끝낼 때는 Ctrl-C를 누릅니다.

## 리뷰어의 체크포인트

- **소켓을 읽는 줄마다 "무엇이 와야 끝나는가"를 묻는다.** `read_to_string`, `read_to_end`, 멈추는 조건이 없는 `lines()`는 상대가 닫아야 끝난다.
- **`read` 한 번으로 요청이 다 왔다고 가정하는가.** TCP는 바이트를 어디서 끊어 줄지 약속하지 않는다.
- **연결을 받은 뒤의 `unwrap()`.** 밖에서 온 값에 달린 것이면 상대가 server를 끝낼 수 있다.
- **시간과 크기의 한도가 있는가.** 아무것도 보내지 않는 상대, 끝없이 긴 한 줄을 보내는 상대가 있다. `set_read_timeout`과 `Read::take`가 표준 라이브러리에 있다.
- **어느 주소에 bind하는가.** `127.0.0.1`은 이 컴퓨터에서만, `0.0.0.0`은 네트워크의 누구나 연결할 수 있다.
