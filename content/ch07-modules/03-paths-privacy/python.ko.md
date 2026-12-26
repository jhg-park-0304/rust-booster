Python에는 "쓰지 말라"는 표시만 있고, Rust에는 "쓸 수 없다"는 검사가 있습니다.

```python
# account.py
class Account:
    def __init__(self, deposit):
        self._balance = deposit      # 밑줄: 밖에서 쓰지 말라는 약속

# main.py
account._balance = 10 ** 9           # 실행된다
```

| | Python | Rust |
|---|---|---|
| 기본값 | 모두 공개 | 모두 private |
| 숨기는 방법 | 이름 앞에 `_`. 약속일 뿐이다 | `pub`을 붙이지 않는다. 컴파일러가 막는다 |
| field 하나만 숨기기 | 할 수 없다 | field마다 `pub`을 정한다 |
| 공개 범위 | 구분이 없다 | `pub(super)`, `pub(crate)`, `pub` |
| 위로 가는 경로 | `from .. import tax` | `super::tax` |
| 지금 위치 기준 | `from . import tax` | `self::tax` |
| 맨 위 기준 | `import shop.tax` | `crate::shop::tax` |

Python에서 "이 값은 이 class만 바꾼다"를 확인하려면 코드 전체를 검색해야 합니다. Rust에서는 field에 `pub`이 없으면 그 module 파일(과 자식 module)만 읽으면 됩니다. 리뷰할 때 읽어야 할 범위가 선언에 적혀 있는 것입니다.

반대로 Python 습관대로 일단 전부 `pub`을 붙이면 이 장점이 사라집니다. `pub`은 필요해질 때 붙입니다.
