In Python there is nothing to decide about what to give a thread. Every thread sees every variable as it is. In Rust, "whose value is this now" has to be settled at the place where the thread is made.

| | Python | Rust |
|---|---|---|
| A thread uses an outside variable | It just does. Everyone sees the same object | It is handed over with `move`, or borrowed inside a scope |
| The original side uses it afterwards | Allowed. Both sides may even change it at once | `E0382` if it was moved. Separate values if it was copied |
| Two threads change the same list | It runs. The result depends on timing | `E0499`. It does not compile |
| When a closure captures a variable | It reads the variable again when called | `move` takes the value when the closure is made |

**Everyone sees the same thing.**

```python
import threading

count = 0
log = ["start"]

def work():
    global count
    count += 10
    log.append("worker")

t = threading.Thread(target=work)
t.start()
t.join()
count += 1
print(count, log)    # 11 ['start', 'worker']
```

The `count` and `log` the thread changed are visible in main as they are. Do the same in Rust with a `move` closure, and the thread increments a copy of `count` and takes `log` whole. main's `count` becomes `1`, and `log` cannot be used in main any more. "Seeing the same thing together" is something Rust gives only when `Arc` and `Mutex` are written out (16.3).

Python's way is convenient, but which thread touches which value is not written in the code. A reviewer has to read all the way through the function to know. In Rust, `move` and the variables the closure uses give the list of what went over to the thread.

**When a closure captures a variable.**

```python
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])            # [2, 2, 2]

funcs = [lambda i=i: i for i in range(3)]
print([f() for f in funcs])            # [0, 1, 2]
```

A Python closure points at the variable `i` itself and reads its value when called. So threads made in a loop all seeing the last `i` is a common bug. A Rust `move` closure takes **the value at the moment it is made**, so `thread::spawn(move || ... i ...)` inside a loop gives each thread its own `i`.
