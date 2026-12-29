Python의 `socket` module은 운영체제의 같은 기능을 거의 그대로 보여 줍니다. 그래서 이 단원에서 멈추는 자리들은 Python에서도 똑같이 멈춥니다.

| | Python | Rust |
|---|---|---|
| 주소를 잡는다 | `socket.create_server(("127.0.0.1", 7878))` | `TcpListener::bind("127.0.0.1:7878")` |
| 연결 하나를 받는다 | `conn, addr = server.accept()` | `let (stream, addr) = listener.accept()?` |
| 줄 단위로 읽는다 | `conn.makefile("rb").readline()` | `BufReader::new(&stream).lines()` |
| 연결을 닫는다 | `conn.close()` 또는 `with conn:` | `stream`이 drop될 때 |
| 읽고 쓰는 것 | `bytes` | `[u8]`. `lines()`는 `String`을 준다 |

```python
import socket

server = socket.create_server(("127.0.0.1", 7878))
while True:
    conn, _ = server.accept()
    with conn:
        line = conn.makefile("rb").readline()
        print(line)              # b'GET / HTTP/1.1\r\n'
```

**닫는 일을 잊을 수 있는가.** Python에서는 `with`나 `close()`를 써야 하고, 잊으면 언제 닫힐지가 garbage collection에 달립니다. 브라우저는 그때까지 기다립니다. Rust에서는 소유자의 scope가 끝나면 닫힙니다. 대신 소유권이 어디로 갔는지를 봐야 합니다. `BufReader::new(stream)`으로 넘기면 그쪽이 사라질 때 닫힙니다.

**같은 연결을 읽으면서 쓰는 것.** Python에서는 `conn` 하나를 아무 데나 넘겨 쓰면 됩니다. Rust에서는 읽는 쪽에 `&stream`을 빌려주어야 뒤에서 다시 쓸 수 있습니다.

**줄 끝.** Python의 `readline()`은 `b'...\r\n'`처럼 줄바꿈을 남기므로 빈 줄은 `b'\r\n'`입니다. Rust의 `lines()`는 `\r\n`을 떼어 내므로 빈 줄은 `""`입니다. 연결이 닫혔을 때도 다릅니다. Python은 `b''`를 돌려주고, Rust는 `None`을 줍니다. `b''`를 확인하지 않는 loop는 Python에서 끝없이 돌지만, `None`은 `unwrap()`에서라도 드러납니다.

실무의 Python에서는 `http.server`나 Flask, FastAPI를 쓰므로 이 층을 볼 일이 드뭅니다. Rust에서도 마찬가지로 axum이나 actix-web을 씁니다. `http.server`에 해당하는 것이 Rust의 표준 라이브러리에는 **없다는** 점만 다릅니다.
