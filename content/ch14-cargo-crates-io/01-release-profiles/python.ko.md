Python에는 컴파일 단계가 없어서 profile이라는 개념이 낯설지만, 같은 일을 하는 switch가 하나 있습니다.

| | Python | Rust |
|---|---|---|
| 개발용 실행 | `python app.py` | `cargo run` (dev profile) |
| 최적화한 실행 | `python -O app.py` | `cargo run --release` |
| 그때 사라지는 검사 | `assert` 문 | `debug_assert!`, 정수 overflow 검사 |
| 어느 쪽인지 알아보기 | `__debug__` | `cfg!(debug_assertions)` |
| 설정을 두는 곳 | 실행할 때의 flag와 환경 변수 | `Cargo.toml`의 `[profile.*]` |

**`python -O`는 `assert` 문을 지웁니다.** 그래서 Python에서도 "`assert`로 입력을 검증하지 말라"고 합니다. `-O`로 실행하면 그 검증이 없어지기 때문입니다. Rust의 `debug_assert!`가 정확히 그 자리에 있습니다. 차이는 이름입니다. Rust의 `assert!`는 release에서도 남고, 사라지는 쪽에는 `debug_`가 붙어 있어서 코드만 보고 구분할 수 있습니다.

**기본이 반대입니다.** Python 프로그램은 대부분 `-O` 없이 배포되므로, 개발할 때 본 동작이 운영에서도 그대로입니다. Rust에서는 배포하는 binary를 release로 빌드하는 것이 보통입니다. 개발 중에 본 것과 사용자가 받는 것이 다른 빌드라는 점을 Python보다 훨씬 자주 생각해야 합니다.

**정수 overflow는 Python에 없는 문제입니다.** Python의 `int`는 필요한 만큼 커집니다.

```python
>>> 200 + 100
300
>>> 2**64 + 1
18446744073709551617
```

Rust의 `u8`, `i32`, `u64`는 크기가 정해져 있고, 넘쳤을 때 무슨 일이 일어나는지가 profile에 따라 달라집니다. Python에서 비슷한 경험을 하는 곳은 NumPy입니다.

```python
>>> np.array([200], dtype=np.uint8) + np.array([100], dtype=np.uint8)
array([44], dtype=uint8)
```

경고 없이 돌아간 값이 나옵니다. Rust의 release 빌드에서 `+`가 하는 일이 이것입니다. NumPy 배열의 dtype을 고를 때 하던 "이 값이 이 크기에 들어가는가"라는 질문을, Rust에서는 모든 정수 타입에 대해 합니다.
