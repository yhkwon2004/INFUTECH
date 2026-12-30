# PC에서 펌웨어 코어를 골든 벡터로 검사한다: make -C firmware/test/host
CORE := ../../lib/infu_core
CFLAGS := -std=c11 -O2 -Wall -Wextra -Werror -ffp-contract=off -I$(CORE)

test: test_golden golden.txt golden_rx.txt
	./test_golden golden.txt
	./test_golden golden_rx.txt

test_golden: test_golden.c $(CORE)/infu_core.c $(CORE)/infu_core.h $(CORE)/infu_weights.h
	$(CC) $(CFLAGS) -o $@ test_golden.c $(CORE)/infu_core.c -lm

clean:
	rm -f test_golden

.PHONY: test clean
