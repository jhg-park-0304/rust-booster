## The one-line model

**A web server is a program that keeps repeating "take one connection, read text from it, write text to it". A connection is read and written like a file, but unlike a file, the other side decides where it ends.**

```rust
use std::io::{BufRead, BufReader};
use std::net::{TcpListener, TcpStream};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();   // take connections to this address

    for stream in listener.incoming() {        // waits for a connection and gives one at a time. Never ends
        handle_connection(stream.unwrap());    // handle one connection
    }                                          // the connection closes when stream is dropped
}

fn handle_connection(stream: TcpStream) {
    let request: Vec<String> = BufReader::new(&stream)
        .lines()
        .map(|line| line.unwrap())
        .take_while(|line| !line.is_empty())   // only up to the empty line
        .collect();

    println!("{request:#?}");
}
```

This chapter is the final project of the Book. It builds a web server with the standard library alone, with no crates. A server for real use is not built this way. The aim is to see what goes on in the place a framework hides, where it gets stuck, and where it dies.

## Two agreements: TCP and HTTP

| | What it takes care of | In Rust |
|---|---|---|
| TCP | Carries bytes in order with none missing. It does not know what they mean | `TcpListener`, `TcpStream` |
| HTTP | Decides what those bytes mean | Not in the standard library. Read it yourself or use a crate |

An HTTP request is text like this. The line break is `\r\n`.

```text
GET /about HTTP/1.1          request line: method, path, version
Host: 127.0.0.1:7878         several lines of headers
Accept: text/html
                             empty line: the headers have ended
(body)                       here, if there is one. A GET usually has none
```

## Where it waits

The first thing to look at in network code is "what has to arrive for this line to move on?"

| Call | What it waits for |
|---|---|
| `TcpListener::bind` | It does not wait. `Err` if it cannot take the port |
| `listener.accept()`, `next` on `incoming()` | one new connection |
| `lines().next()` | a line break, or the connection closing |
| `read(&mut buf)` | at least 1 byte. **There is no promise that it fills buf** |
| `read_to_string`, `read_to_end` | **the other side closing the connection** |
| `write_all` | room in the operating system's buffer. It usually finishes at once |

A browser sends its request and keeps the connection open to receive the answer. So a server that reads the request with `read_to_string` gets stuck. HTTP says where a request ends: the headers at the empty line, the body after as much as `Content-Length` says.

## Who owns the connection

A `TcpStream` is a value with a `Drop`. **When it is dropped, the connection closes.** If `handle_connection` takes `stream` by value, the connection closes when the function ends, and the browser knows that "the whole answer has come".

To both read and write, lend it to the reading side.

| Code | Result |
|---|---|
| `BufReader::new(stream)` | `stream` is moved. It cannot be used further down |
| `BufReader::new(&stream)` | Lends it. `Read` is implemented for `&TcpStream` as well |

## Whose failure is it

| Failure | Who decides it | How to treat it |
|---|---|---|
| `bind` could not take the port | the environment it runs in | leave a message and end |
| Not one line of a request came | the other side | pass over that one connection |
| It broke off while reading, or is not UTF-8 | the other side | pass over that one connection |

The Book's code uses `unwrap()` everywhere to stay short. In a server with one thread that means "one odd connection and the server ends". The problems of this chapter look at those places one by one.

## Try it yourself

Put the code above in `src/main.rs` of a project made with `cargo new hello`, do `cargo run`, and open `http://127.0.0.1:7878` in a browser. No answer is written yet, so the browser shows an error, and the terminal shows the request the browser sent. One reload may show several requests, because the browser asks for an icon (`/favicon.ico`) separately or tries again. Press Ctrl-C to stop it.

## Reviewer's checkpoints

- **For every line that reads a socket, ask "what has to arrive for it to finish?"** `read_to_string`, `read_to_end` and a `lines()` with no stopping condition finish only when the other side closes.
- **Does it assume that one `read` brings the whole request?** TCP makes no promise about where the bytes are cut.
- **An `unwrap()` after a connection has been accepted.** If it depends on a value from outside, the other side can end the server.
- **Are there limits on time and size?** Some send nothing, and some send one line without end. `set_read_timeout` and `Read::take` are in the standard library.
- **Which address does it bind to?** `127.0.0.1` can be reached only from this computer, `0.0.0.0` by anyone on the network.
