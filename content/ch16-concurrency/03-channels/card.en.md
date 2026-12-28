## One-line model

**A channel is a passage: values put in at one end (the `Sender`) come out at the other end (the `Receiver`) in the order they were put in. `send` hands over ownership of the value. When no `Sender` is left the channel closes, and that is when the receiving loop ends.**

```rust
use std::sync::mpsc;
use std::thread;

let (tx, rx) = mpsc::channel();

thread::spawn(move || {
    tx.send(String::from("hi")).unwrap();     // tx belongs to this thread
});

let received = rx.recv().unwrap();            // waits until a value arrives
```

`mpsc` is multiple producer, single consumer. There can be several senders and there is one receiver.

## Sending

| Fact | Meaning |
|---|---|
| `tx.send(value)` moves `value` | Using it after sending is `E0382`. Two threads never have the same value at once |
| `send` does not wait | The buffer of `mpsc::channel()` has no end. A slow receiver does not stop the sender |
| `send` returns a `Result` | `Err` if the `Receiver` is gone. The value you tried to send is inside it |
| `tx.clone()` | One more `Sender` for the same channel |

## Receiving

| Call | When no value is there yet | When the channel is closed and nothing is left |
|---|---|---|
| `rx.recv()` | **Stops** until one arrives | `Err(RecvError)` |
| `rx.try_recv()` | `Err(Empty)` at once | `Err(Disconnected)` |
| `for v in rx` | Stops until one arrives | The loop ends |

"Closed" means **not one** `Sender` is left. Values sent before it closed can still be received, in order, after it has closed.

## Order

| Values | Order of receiving |
|---|---|
| Values sent by one `Sender` | Exactly the order of sending |
| Values sent by different `Sender`s | Not fixed. It can differ from run to run |

## A program that never ends

`for v in rx` ends only when every `Sender` is gone. While even one is alive it assumes "more may come" and waits forever.

```rust
let (tx, rx) = mpsc::channel();

for id in 0..3 {
    let tx = tx.clone();                  // each thread gets a clone
    thread::spawn(move || tx.send(id).unwrap());
}
drop(tx);                                 // drop the original. Without this line the loop below never ends

for v in rx {
    println!("{v}");
}
```

The original `tx` sends nothing, but it is a live `Sender`. **The compiler does not catch this.** There is no error and no panic; the program just sits there.

## Reviewer checkpoints

- **Where there is a receiving loop, count the `Sender`s.** There is the original made by `channel()` and one more for every `clone()`. Check where each of them is dropped. If even one outlives the receiving loop, the program never ends.
- **Code that `join`s a thread waiting in `recv()`.** Look at who sends the value that thread is waiting for, and whether it is sent **before** the join. Send it after the join and the two wait for each other.
- **`send(...).unwrap()`.** If the receiver ends first, the sending thread panics. If the receiver may `break` out in the middle, the sender has to take the `Err` and end quietly.
- **The buffer of `mpsc::channel()` has no end.** If the sender is faster than the receiver, memory keeps growing. When the speeds have to match, use `mpsc::sync_channel(n)`: once the buffer is full, `send` waits.
- **Code that relies on the order of values from several `Sender`s.** If order matters, send a mark with the value, such as `(id, value)`, and sort it out on the receiving side.
- **A value that was sent belongs to the receiver.** Take out beforehand whatever is still needed after sending.
