## 한 줄 모델

**응답은 status line, header, 빈 줄, body를 이어 붙인 글자다. 요청마다 다른 것은 status와 내용뿐이므로, 그 둘을 먼저 정하고 쓰는 일은 한 곳에서 한다.**

```rust
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::net::TcpStream;

fn handle_connection(mut stream: TcpStream) {
    let request_line = BufReader::new(&stream).lines().next().unwrap().unwrap();

    let (status_line, filename) = if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "hello.html")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "404.html")
    };

    let contents = fs::read_to_string(filename).unwrap();
    let length = contents.len();
    let response = format!("{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}");

    stream.write_all(response.as_bytes()).unwrap();
}
```

## 응답의 모양

```text
HTTP/1.1 200 OK\r\n          status line
Content-Length: 15\r\n       header
\r\n                         빈 줄: header가 끝났다
<h1>Hello!</h1>              body, 정확히 Content-Length 바이트
```

| 틀리는 곳 | 증상 |
|---|---|
| 빈 줄이 없다 | body가 header로 읽힌다. 브라우저에 빈 화면이나 에러가 나온다 |
| `Content-Length`가 글자 수다 | 영어 페이지는 멀쩡하고 다른 글자가 있는 페이지의 끝이 잘린다 |
| `\n`만 쓴다 | 관대한 client는 읽어 준다. 약속은 `\r\n`이다 |

`str::len()`은 바이트 수이므로 `Content-Length`에 그대로 맞습니다.

자주 보는 status는 이 정도입니다.

| 숫자 | 뜻 |
|---|---|
| 200 OK | 여기 있다 |
| 400 BAD REQUEST | 요청을 이해할 수 없다 |
| 404 NOT FOUND | 그런 것은 없다 |
| 500 INTERNAL SERVER ERROR | server 쪽의 잘못이다 |
| 503 SERVICE UNAVAILABLE | 지금은 받을 수 없다. 나중에 다시 오라 |

## 갈라지는 것만 갈라지게

처음 쓴 코드는 `if`와 `else` 안에 "파일을 읽고, 길이를 재고, 응답을 쓰는" 일이 두 번 들어 있기 쉽습니다. 위의 코드는 갈라지는 값 둘만 tuple로 받습니다.

| | `if`와 `else`에 전부 두 번 | 다른 값만 tuple로 |
|---|---|---|
| 페이지가 늘면 | 여러 줄이 한 벌씩 늘어난다 | 한 줄이 늘어난다 |
| header를 하나 더하면 | 모든 갈래를 고쳐야 한다 | 한 곳만 고친다 |
| 한 갈래만 고치고 잊는 실수 | 생길 수 있다 | 생길 자리가 없다 |

갈래가 셋이 되면 `match`가 읽기 좋습니다. 이때 `String`은 `&str`로 바꿔서 줍니다. `==`와 달리 `match`의 문자열 literal은 `&str`하고만 맞습니다.

```rust
match request_line.as_str() {
    "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hello.html"),
    "GET /about HTTP/1.1" => ("HTTP/1.1 200 OK", "about.html"),
    _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
}
```

## 요청의 글자를 어디까지 믿는가

요청은 누구나 보낼 수 있는 글자입니다. 그 글자가 코드의 어디로 흘러가는지가 중요합니다.

| 흘러가는 곳 | 일어날 수 있는 일 |
|---|---|
| 정해 둔 literal과 비교만 한다 | 모르는 것은 404. 안전하다 |
| 파일 이름이 된다 | `/../secret.txt`로 폴더 밖을 읽힌다 |
| 응답 HTML에 그대로 들어간다 | 보낸 글자가 다른 방문자의 브라우저에서 실행될 수 있다 |
| `parse().unwrap()`에 들어간다 | 숫자가 아닌 것을 보내 panic시킨다 |

Rust가 막아 주는 것은 메모리 버그입니다. 여기의 네 줄은 모두 타입이 맞는 안전한 코드에서 일어납니다.

## 리뷰어의 체크포인트

- **`Content-Length`가 바이트 수인가.** `chars().count()`는 틀리다. body를 바꾼 뒤에 잰 길이인지도 본다.
- **빈 줄이 있는가.** `\r\n\r\n`이 header와 body 사이에 정확히 한 번 있어야 한다.
- **요청에서 온 값이 `fs`나 `Path`로 들어가는가.** 폴더 밖을 가리킬 수 있는지 본다.
- **실패하는 길을 누가 지나가 봤는가.** 404, 빈 요청, 없는 파일은 개발 중에 잘 지나가지 않는 길이다.
- **갈래마다 같은 일을 되풀이하는가.** 다른 값만 남기고 밖으로 뺀다.
- **`write`가 아니라 `write_all`인가.** `write`는 일부만 쓰고 쓴 만큼의 수를 돌려줄 수 있다.
