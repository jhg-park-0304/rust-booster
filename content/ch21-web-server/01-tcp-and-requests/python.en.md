Python's `socket` module shows the same facilities of the operating system almost as they are. So the places that get stuck in this lesson get stuck in Python in just the same way.

| | Python | Rust |
|---|---|---|
| Take an address | `socket.create_server(("127.0.0.1", 7878))` | `TcpListener::bind("127.0.0.1:7878")` |
| Take one connection | `conn, addr = server.accept()` | `let (stream, addr) = listener.accept()?` |
| Read line by line | `conn.makefile("rb").readline()` | `BufReader::new(&stream).lines()` |
| Close the connection | `conn.close()` or `with conn:` | when `stream` is dropped |
| What is read and written | `bytes` | `[u8]`. `lines()` gives a `String` |

```python
import socket

server = socket.create_server(("127.0.0.1", 7878))
while True:
    conn, _ = server.accept()
    with conn:
        line = conn.makefile("rb").readline()
        print(line)              # b'GET / HTTP/1.1\r\n'
```

**Can closing be forgotten?** In Python you have to use `with` or `close()`, and if you forget, when it closes is up to garbage collection. The browser waits until then. In Rust it closes when the owner's scope ends. In exchange, you have to look at where the ownership went. Hand it over with `BufReader::new(stream)` and it closes when that goes away.

**Reading and writing on the same connection.** In Python the one `conn` can be passed anywhere and used. In Rust you have to lend `&stream` to the reading side in order to use it again further down.

**Line endings.** Python's `readline()` keeps the line break, as in `b'...\r\n'`, so an empty line is `b'\r\n'`. Rust's `lines()` strips `\r\n`, so an empty line is `""`. They differ when the connection has closed, too. Python returns `b''`, and Rust gives `None`. A loop that does not check for `b''` spins without end in Python, while a `None` shows itself, if only at an `unwrap()`.

In practice Python uses `http.server`, Flask or FastAPI, so this layer is rarely seen. It is the same in Rust, with axum or actix-web. The one difference is that Rust's standard library has **nothing** that corresponds to `http.server`.
