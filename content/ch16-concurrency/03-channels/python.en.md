What corresponds to a channel in Python is `queue.Queue`. It is used in much the same way, and two things differ: whose the value is once it is put in, and how you know that "no more is coming".

| | Python `queue.Queue` | Rust `mpsc::channel` |
|---|---|---|
| Putting in | `q.put(x)`. The putter can go on using `x` | `tx.send(x)`. `x` has gone over. Using it afterwards is `E0382` |
| Taking out | `q.get()`. Stops until something arrives | `rx.recv()`. Stops until something arrives |
| The sign that no more is coming | You send it yourself, usually a value such as `None` | The channel closes by itself once every `Sender` is gone |
| If the sign is left out | `get()` waits forever | If even one `Sender` is left, `recv()` waits forever |
| The two ends | One queue that everyone puts into and takes from | The sending end and the receiving end are different types |

**Whose the value is.**

```python
import queue

q = queue.Queue()
report = ["3 files checked"]
q.put(report)
report.append("changed after put")
print(q.get())    # ['3 files checked', 'changed after put']
```

What went into the queue is not a copy of the list but the same list. What the putter changed afterwards shows on the receiving side. Two threads can touch the same object at once, and the queue does nothing to stop it. Rust's `send` moves the value, so the sender is left without it. "Passing messages means nothing is shared" is guaranteed by the types, not by agreement.

**The sign that no more is coming.**

```python
def worker():
    for n in (10, 20, 30):
        q.put(n)
    q.put(None)              # send the end marker yourself

threading.Thread(target=worker).start()
while (value := q.get()) is not None:
    print("got", value)
```

In Python you choose a value that marks the end and send it yourself. With several senders you also have to count how many of them to receive before the end. In Rust the sign is the `Sender` going away. When a thread ends its `Sender` is dropped too, so the sign cannot be left out.

In exchange there is the opposite mistake. **If an unused `Sender` is alive somewhere**, the channel does not close. The symptom is the same as leaving out the `None` in Python: the program sits there with no error.
