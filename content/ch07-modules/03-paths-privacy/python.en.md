Python only has a sign that says "do not use this"; Rust has a check that says "you cannot".

```python
# account.py
class Account:
    def __init__(self, deposit):
        self._balance = deposit      # underscore: a promise not to touch it from outside

# main.py
account._balance = 10 ** 9           # runs
```

| | Python | Rust |
|---|---|---|
| Default | everything is public | everything is private |
| How to hide | a leading `_`; only a convention | leave out `pub`; the compiler enforces it |
| Hiding one field | not possible | each field has its own `pub` |
| How far public | no distinction | `pub(super)`, `pub(crate)`, `pub` |
| A path going up | `from .. import tax` | `super::tax` |
| Relative to here | `from . import tax` | `self::tax` |
| From the top | `import shop.tax` | `crate::shop::tax` |

To confirm in Python that "only this class changes this value", you have to search the whole code base. In Rust, when a field has no `pub`, reading that module's file (and its child modules) is enough. The declaration tells the reviewer how much has to be read.

The other way round: putting `pub` on everything out of Python habit throws that advantage away. Add `pub` when it becomes necessary.
