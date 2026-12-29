## The one-line model

**A response is text made by joining a status line, headers, an empty line and a body. Only the status and the content differ from request to request, so decide those two first and do the writing in one place.**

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

## The shape of a response

```text
HTTP/1.1 200 OK\r\n          status line
Content-Length: 15\r\n       header
\r\n                         empty line: the headers have ended
<h1>Hello!</h1>              body, exactly Content-Length bytes
```

| Where it goes wrong | Symptom |
|---|---|
| No empty line | The body is read as headers. The browser shows a blank page or an error |
| `Content-Length` is the number of characters | Pages in English are fine, and pages with other letters lose their end |
| Only `\n` is written | A lenient client reads it. The agreement is `\r\n` |

`str::len()` is the number of bytes, so it fits `Content-Length` as it is.

The statuses seen most are about these.

| Number | Meaning |
|---|---|
| 200 OK | here it is |
| 400 BAD REQUEST | the request cannot be understood |
| 404 NOT FOUND | there is no such thing |
| 500 INTERNAL SERVER ERROR | the fault is on the server's side |
| 503 SERVICE UNAVAILABLE | it cannot be taken now. Come back later |

## Branch only on what differs

A first version easily has "read the file, measure the length, write the response" twice, once in the `if` and once in the `else`. The code above receives only the two values that differ, as a tuple.

| | Everything twice, in `if` and `else` | Only the differing values, as a tuple |
|---|---|---|
| One more page | several more lines, a whole set | one more line |
| One more header | every branch has to be changed | one place |
| Changing one branch and forgetting the other | can happen | has no place to happen |

With three branches `match` reads better. Then turn the `String` into a `&str` for it. Unlike `==`, a string literal in a `match` fits only a `&str`.

```rust
match request_line.as_str() {
    "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hello.html"),
    "GET /about HTTP/1.1" => ("HTTP/1.1 200 OK", "about.html"),
    _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
}
```

## How far to trust the text of a request

A request is text that anyone can send. What matters is where in the code that text flows to.

| Where it flows to | What can happen |
|---|---|
| Only compared with fixed literals | Whatever is unknown is a 404. Safe |
| Becomes a file name | `/../secret.txt` has something outside the folder read |
| Goes into the HTML of the response as it is | The text sent may be run in another visitor's browser |
| Goes into `parse().unwrap()` | Something that is not a number is sent to cause a panic |

What Rust prevents is memory bugs. All four rows here happen in safe code whose types are right.

## Reviewer's checkpoints

- **Is `Content-Length` a number of bytes?** `chars().count()` is wrong. Also see whether the length was measured after the last change to the body.
- **Is the empty line there?** `\r\n\r\n` has to stand between the headers and the body exactly once.
- **Does a value from the request go into `fs` or `Path`?** See whether it can point outside the folder.
- **Has anyone been down the failing paths?** A 404, an empty request and a missing file are paths seldom taken during development.
- **Does each branch repeat the same work?** Leave only the values that differ and move the rest out.
- **Is it `write_all` and not `write`?** `write` may write only a part and return how much it wrote.
