# Build with GNU make (on Windows/MinGW: mingw32-make).
CXX      ?= g++
CXXFLAGS ?= -std=c++17 -O2 -Wall -Wextra
PY       ?= py
INPUT    ?= tests/test_inputs/square_4.txt

.PHONY: all brute genetic greedy test bench clean

all: bin/brute_force bin/genetic bin/greedy

bin:
	mkdir -p bin

bin/brute_force: src/brute_force/fault_tolerant_BF.cpp | bin
	$(CXX) $(CXXFLAGS) $< -o $@

bin/genetic: src/genetic/genetic.cpp | bin
	$(CXX) $(CXXFLAGS) $< -o $@

bin/greedy: src/greedy/greedy.cpp | bin
	$(CXX) $(CXXFLAGS) $< -o $@

# brute force asks for the file name on stdin and reads its own format: no header, 1-based "u v weight" (e.g. INPUT=src/brute_force/test1.txt)
brute: bin/brute_force
	echo $(INPUT) | ./bin/brute_force

genetic: bin/genetic
	./bin/genetic $(INPUT)

greedy: bin/greedy
	./bin/greedy $(INPUT)

# checks all three solvers on hand-solved and random networks
test:
	$(PY) tests/check_solvers.py

# 30 random networks per size + TTU campus; writes results/raw_data and site/public/data/benchmark.json
bench:
	$(PY) scripts/benchmark.py

clean:
	rm -rf bin build
