The same job in Python looks like this.

| | Python | Rust |
|---|---|---|
| Arguments | `sys.argv`. A list | `env::args()`. An iterator |
| Reading by position | `sys.argv[1]` | call `args.next()` in order |
| When missing | `IndexError` | `None` |
| Reading with an iterator | `next(it, None)` | `args.next()` |
| Picking lines | `[line for line in text.splitlines() if query in line]` | `text.lines().filter(\|line\| line.contains(query)).collect()` |

**Python has no `clone` question.** `query = sys.argv[1]` only makes one more name pointing at that string object in the list. Nothing decides who the owner is, so the problem "you cannot take a value out of something borrowed" never comes up. That a Rust function taking `&[String]` had to `clone`, and that this went away when it was handed the iterator, is a story only a language with ownership can tell.

**`next(it, None)` and `match args.next()`.** Python's `next(it)` raises `StopIteration` when there is no item. Given a default as a second argument, it returns that value. Rust's `next()` always gives an `Option`, so a `match` deals with both cases.

**The cost of abstraction.** In Python, code that does the same job runs at different speeds depending on how it is written. `filter(lambda line: query in line, lines)` makes a function call per item, so it is noticeably slower than a list comprehension with the same condition. So in Python there are times when "the readable way" and "the fast way" have to be weighed.

In Rust that weighing is mostly unnecessary. As the Book measured, a chain compiles to nearly the same code as a loop written by hand. Writing with iterators does not slow the program down, so the choice can go to whatever reads best.
