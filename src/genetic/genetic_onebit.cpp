// PAST ATTEMPT: bit-string genetic algorithm. Replaced by the random-key GA in
// genetic.cpp, which finds cheaper networks on larger inputs. Kept for reference
// and comparison; it is not built by the Makefile or used by the benchmark.
// Design: Neel (README "Genetic Algorithm"). Implementation: Brady, with Claude Code.
//
// Genetic algorithm for the cheapest survivable (2-edge-connected) network.
//
// Chromosome: one bit per possible link (1 = build it), the same search space
// brute force enumerates. Each generation:
//   select parents (tournament of 3) -> uniform crossover -> mutate (each bit
//   flips with probability 1/m) -> repair (add the cheapest link that covers a
//   bridge or joins two pieces until survivable) -> prune (drop the most
//   expensive links that are not needed) -> score.
// Fitness = total cost + PENALTY x (bridges + extra pieces); PENALTY is larger
// than the cost of every link combined, so an invalid design never beats a
// valid one. The best 2 designs carry over unchanged (elitism). Stops after
// 500 generations or 100 generations with no improvement.
//
// Usage:  g++ -std=c++17 -O2 src/genetic/genetic_onebit.cpp -o bin/genetic_onebit
//         genetic_onebit <network file> [seed]
// Input:  first line 'n' or 'n m', then 'u v cost' lines, nodes 0..n-1
//         (lines starting with '#' are ignored).
// Output: same layout as greedy.cpp, plus the seed and generations used.

#include <algorithm>
#include <chrono>
#include <fstream>
#include <iostream>
#include <numeric>
#include <random>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

struct Link {
    int u, v;
    double cost;
};

const int POPULATION = 100;
const int MAX_GENERATIONS = 500;
const int STALL_LIMIT = 100;
const int TOURNAMENT = 3;
const int ELITE = 2;

int n, m;
vector<Link> links;
double PENALTY;

// Bridges and number of connected pieces of the network made of `on` links.
// Tarjan's bridge-finding, O(n + chosen links).
void analyse(const vector<char>& on, vector<int>& bridges, int& pieces) {
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i < m; i++)
        if (on[i]) {
            adj[links[i].u].push_back({links[i].v, i});
            adj[links[i].v].push_back({links[i].u, i});
        }
    vector<int> disc(n, -1), low(n, 0), parentLink(n, -1), next(n, 0);
    bridges.clear();
    pieces = 0;
    int timer = 0;
    for (int s = 0; s < n; s++) {
        if (disc[s] != -1) continue;
        pieces++;
        vector<int> stack = {s};
        disc[s] = low[s] = timer++;
        while (!stack.empty()) {
            int x = stack.back();
            if (next[x] < (int)adj[x].size()) {
                auto [y, li] = adj[x][next[x]++];
                if (li == parentLink[x]) continue;
                if (disc[y] == -1) {
                    disc[y] = low[y] = timer++;
                    parentLink[y] = li;
                    stack.push_back(y);
                } else {
                    low[x] = min(low[x], disc[y]);
                }
            } else {
                stack.pop_back();
                if (!stack.empty()) {
                    int p = stack.back();
                    low[p] = min(low[p], low[x]);
                    if (low[x] > disc[p]) bridges.push_back(parentLink[x]);
                }
            }
        }
    }
}

double fitness(const vector<char>& on) {
    vector<int> bridges;
    int pieces;
    analyse(on, bridges, pieces);
    double cost = 0;
    for (int i = 0; i < m; i++)
        if (on[i]) cost += links[i].cost;
    return cost + PENALTY * (bridges.size() + (pieces - 1));
}

// Label each node with the piece it belongs to, optionally ignoring one link.
vector<int> label(const vector<char>& on, int skip) {
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; i++)
        if (on[i] && i != skip) {
            adj[links[i].u].push_back(links[i].v);
            adj[links[i].v].push_back(links[i].u);
        }
    vector<int> piece(n, -1);
    int id = 0;
    for (int s = 0; s < n; s++) {
        if (piece[s] != -1) continue;
        vector<int> stack = {s};
        piece[s] = id;
        while (!stack.empty()) {
            int x = stack.back();
            stack.pop_back();
            for (int y : adj[x])
                if (piece[y] == -1) {
                    piece[y] = id;
                    stack.push_back(y);
                }
        }
        id++;
    }
    return piece;
}

// Add cheap links until the network is connected and has no bridge.
void repair(vector<char>& on) {
    while (true) {
        vector<int> bridges;
        int pieces;
        analyse(on, bridges, pieces);
        if (pieces == 1 && bridges.empty()) return;
        // Disconnected: join two pieces. Bridge: reconnect the two sides it separates.
        vector<int> piece = label(on, pieces > 1 ? -1 : bridges[0]);
        int best = -1;
        for (int i = 0; i < m; i++)
            if (!on[i] && piece[links[i].u] != piece[links[i].v] &&
                (best == -1 || links[i].cost < links[best].cost))
                best = i;
        if (best == -1) return;  // no link can fix it (only if the input graph itself is not survivable)
        on[best] = 1;
    }
}

// Remove links, most expensive first, whenever the network stays survivable.
void prune(vector<char>& on) {
    vector<int> chosen;
    for (int i = 0; i < m; i++)
        if (on[i]) chosen.push_back(i);
    sort(chosen.begin(), chosen.end(), [](int a, int b) { return links[a].cost > links[b].cost; });
    vector<int> bridges;
    int pieces;
    for (int i : chosen) {
        on[i] = 0;
        analyse(on, bridges, pieces);
        if (pieces != 1 || !bridges.empty()) on[i] = 1;
    }
}

int main(int argc, char* argv[]) {
    if (argc < 2) {
        cerr << "usage: " << argv[0] << " <network file> [seed]\n";
        return 1;
    }
    ifstream in(argv[1]);
    if (!in) {
        cerr << "could not open " << argv[1] << "\n";
        return 1;
    }
    unsigned seed = argc > 2 ? stoul(argv[2]) : 1;

    string line;
    bool header = false;
    while (getline(in, line)) {
        if (line.empty() || line[0] == '#') continue;
        istringstream ss(line);
        if (!header) {
            ss >> n;  // 'n' or 'n m'; m is recounted from the links
            header = true;
            continue;
        }
        Link L;
        if (ss >> L.u >> L.v >> L.cost) links.push_back(L);
    }
    m = links.size();
    if (n < 3) {
        cout << "no valid design: a survivable network needs at least 3 nodes\n";
        return 0;
    }

    auto start = chrono::steady_clock::now();
    mt19937 rng(seed);
    uniform_real_distribution<double> coin(0.0, 1.0);

    PENALTY = 1;
    for (auto& L : links) PENALTY += L.cost;

    // Minimum spanning tree (Kruskal) for seeded starting designs.
    vector<int> order(m);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [](int a, int b) { return links[a].cost < links[b].cost; });
    vector<int> root(n);
    iota(root.begin(), root.end(), 0);
    auto find = [&](int x) {
        while (root[x] != x) x = root[x] = root[root[x]];
        return x;
    };
    vector<char> mst(m, 0);
    for (int i : order) {
        int a = find(links[i].u), b = find(links[i].v);
        if (a != b) {
            root[a] = b;
            mst[i] = 1;
        }
    }

    // Initial population: half random designs (about 4 links per site),
    // half the MST plus a few random extra links.
    double pRandom = min(1.0, 4.0 / (n - 1));
    double pExtra = min(1.0, 2.0 / (n - 1));
    vector<vector<char>> pop(POPULATION, vector<char>(m, 0));
    for (int k = 0; k < POPULATION; k++) {
        for (int i = 0; i < m; i++) {
            if (k % 2 == 0) pop[k][i] = coin(rng) < pRandom;
            else pop[k][i] = mst[i] || coin(rng) < pExtra;
        }
        repair(pop[k]);
        prune(pop[k]);
    }
    vector<double> fit(POPULATION);
    for (int k = 0; k < POPULATION; k++) fit[k] = fitness(pop[k]);

    auto bestIndex = [&]() { return (int)(min_element(fit.begin(), fit.end()) - fit.begin()); };
    vector<char> best = pop[bestIndex()];
    double bestFit = fit[bestIndex()];

    uniform_int_distribution<int> pick(0, POPULATION - 1);
    auto tournament = [&]() {
        int w = pick(rng);
        for (int t = 1; t < TOURNAMENT; t++) {
            int c = pick(rng);
            if (fit[c] < fit[w]) w = c;
        }
        return w;
    };

    double mutation = 1.0 / m;
    int gen = 0, stall = 0;
    for (; gen < MAX_GENERATIONS && stall < STALL_LIMIT; gen++) {
        vector<int> rank(POPULATION);
        iota(rank.begin(), rank.end(), 0);
        sort(rank.begin(), rank.end(), [&](int a, int b) { return fit[a] < fit[b]; });
        vector<vector<char>> next;
        for (int e = 0; e < ELITE; e++) next.push_back(pop[rank[e]]);
        while ((int)next.size() < POPULATION) {
            const auto& a = pop[tournament()];
            const auto& b = pop[tournament()];
            vector<char> child(m);
            for (int i = 0; i < m; i++) {
                child[i] = coin(rng) < 0.5 ? a[i] : b[i];
                if (coin(rng) < mutation) child[i] = !child[i];
            }
            repair(child);
            prune(child);
            next.push_back(child);
        }
        pop.swap(next);
        for (int k = 0; k < POPULATION; k++) fit[k] = fitness(pop[k]);
        int bi = bestIndex();
        if (fit[bi] < bestFit - 1e-9) {
            bestFit = fit[bi];
            best = pop[bi];
            stall = 0;
        } else {
            stall++;
        }
    }

    auto end = chrono::steady_clock::now();
    double micros = chrono::duration<double, micro>(end - start).count();

    vector<int> bridges;
    int pieces;
    analyse(best, bridges, pieces);
    double total = 0;
    int used = 0;
    cout << "chosen links (u v cost):\n";
    for (int i = 0; i < m; i++)
        if (best[i]) {
            cout << "  " << links[i].u << " " << links[i].v << " " << links[i].cost << "\n";
            total += links[i].cost;
            used++;
        }
    cout << "nodes " << n << "\n";
    cout << "links_used " << used << "\n";
    cout << "total_cost " << total << "\n";
    cout << "seed " << seed << "\n";
    cout << "generations " << gen << "\n";
    cout << "time_microseconds " << micros << "\n";
    cout << "valid " << (pieces == 1 && bridges.empty() ? "yes" : "NO") << "\n";
    return 0;
}
