// Random-key genetic algorithm for the cheapest survivable (2-edge-connected) network.
// This is the project's genetic algorithm. It keeps the GA loop of the earlier
// bit-string version (genetic_onebit.cpp) but uses a different chromosome
// representation and decoder.
// Design: Neel. Builds on Brady's genetic_onebit.cpp (bridge check, input/output,
// generational loop); decoder speed-up by Claude Code.
//
// Chromosome: m real-valued keys in [0, 1], one per possible link. Sorting links
// by key (smallest first) yields a priority order passed to a deterministic decoder:
//   1a. Connect phase: Kruskal in key order (only links joining two groups), n-1 links.
//   1b. Cover phase:   in key order, add only links that cover a remaining bridge,
//                      until none remain (at most n-1 more links).
//   2.  Trim phase:    walk added links in reverse; drop any link whose removal
//                      leaves the network connected and bridgeless.
// Skipping links that cannot help keeps every decode to about 2n links instead of
// most of the m possible links, which is what makes the full campus fast.
// Because the decoder always produces a survivable network (whenever the input
// graph is survivable), no penalty term or repair step is needed.
//
// Each generation:
//   select parents (tournament of 3) -> uniform crossover -> mutate (each key
//   replaced with a new random key with probability 1/m) -> decode & score.
// The best 2 designs carry over unchanged (elitism). Stops after 500
// generations or 100 generations with no improvement.
//
// Usage:  genetic <network file> [seed]
// Input:  first line 'n' or 'n m', then 'u v cost' lines, nodes 0..n-1
//         (lines starting with '#' are ignored).
// Output: same layout as greedy.cpp, plus seed and generations.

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
const double GREEDY_NOISE = 0.05;

int n, m;
vector<Link> links;

// Bridges and number of connected pieces of the network made of the links in
// `chosen` (a list of link indices). Tarjan's bridge-finding, O(n + chosen links).
// Only the chosen links are scanned, not all m possible links, which matters on
// the full campus (m = 1431 but a design uses only about n links).
void analyse(const vector<int>& chosen, vector<int>& bridges, int& pieces) {
    static vector<vector<pair<int, int>>> adj;  // reused between calls to avoid reallocating
    adj.resize(n);
    for (auto& a : adj) a.clear();
    for (int i : chosen) {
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

bool isSurvivable(const vector<int>& chosen) {
    vector<int> bridges;
    int pieces;
    analyse(chosen, bridges, pieces);
    return pieces == 1 && bridges.empty();
}

// Label every node with its 2-edge-connected component: the connected pieces left
// after deleting every bridge. A new link (u, v) covers at least one bridge exactly
// when label[u] != label[v], because then the bridges between them are no longer
// the only route.
void twoEdgeLabels(const vector<int>& chosen, const vector<int>& bridges, vector<int>& label) {
    static vector<char> isBridge;
    static vector<vector<int>> adj;
    isBridge.assign(m, 0);
    for (int b : bridges) isBridge[b] = 1;
    adj.resize(n);
    for (auto& a : adj) a.clear();
    for (int i : chosen)
        if (!isBridge[i]) {
            adj[links[i].u].push_back(links[i].v);
            adj[links[i].v].push_back(links[i].u);
        }
    label.assign(n, -1);
    int id = 0;
    for (int s = 0; s < n; s++) {
        if (label[s] != -1) continue;
        vector<int> stack = {s};
        label[s] = id;
        while (!stack.empty()) {
            int x = stack.back();
            stack.pop_back();
            for (int y : adj[x])
                if (label[y] == -1) {
                    label[y] = id;
                    stack.push_back(y);
                }
        }
        id++;
    }
}

// List of the link indices that are switched on.
vector<int> chosenList(const vector<char>& on) {
    vector<int> chosen;
    for (int i = 0; i < m; i++)
        if (on[i]) chosen.push_back(i);
    return chosen;
}

// Decode a key vector into a survivable network (`on`) and return its total cost.
double decode(const vector<double>& keys, vector<char>& on) {
    vector<int> order(m);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int a, int b) { return keys[a] < keys[b]; });

    on.assign(m, 0);
    vector<int> added;
    added.reserve(2 * n);

    // 1a. Connect phase: Kruskal's algorithm in key order. Take a link only if it
    // joins two separate groups (union-find), so this adds exactly n-1 links and
    // never wastes links inside an already-connected group.
    vector<int> root(n);
    iota(root.begin(), root.end(), 0);
    auto find = [&](int x) {
        while (root[x] != x) x = root[x] = root[root[x]];  // path compression
        return x;
    };
    int groups = n;
    for (int i : order) {
        if (groups == 1) break;
        int a = find(links[i].u), b = find(links[i].v);
        if (a == b) continue;
        root[a] = b;
        groups--;
        on[i] = 1;
        added.push_back(i);
    }

    // 1b. Cover phase: walk the key order again and take a link only if it covers
    // at least one remaining bridge (its ends are in different 2-edge-connected
    // components). Each such link removes one or more bridges, so at most n-1 more
    // are added. One pass is enough: components only merge as links are added, so a
    // link skipped once can never become useful later.
    vector<int> bridges, label;
    int pieces;
    analyse(added, bridges, pieces);
    if (pieces == 1 && !bridges.empty()) {
        twoEdgeLabels(added, bridges, label);
        for (int i : order) {
            if (on[i] || label[links[i].u] == label[links[i].v]) continue;
            on[i] = 1;
            added.push_back(i);
            analyse(added, bridges, pieces);
            if (bridges.empty()) break;
            twoEdgeLabels(added, bridges, label);
        }
    }

    // 2. Trim phase: test added links in reverse order (last added first) and drop
    // any whose removal keeps the network connected and bridgeless.
    vector<int> current;
    for (int k = (int)added.size() - 1; k >= 0; k--) {
        int i = added[k];
        on[i] = 0;
        current.clear();
        for (int j : added)
            if (on[j]) current.push_back(j);
        if (!isSurvivable(current)) on[i] = 1;
    }

    double cost = 0;
    for (int i = 0; i < m; i++)
        if (on[i]) cost += links[i].cost;
    return cost;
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
    uniform_real_distribution<double> noise(-GREEDY_NOISE, GREEDY_NOISE);

    double maxCost = 0;
    for (const auto& L : links) maxCost = max(maxCost, L.cost);
    if (maxCost <= 0) maxCost = 1.0;

    // Initial population: half uniform random keys, half near-greedy
    // (normalized cost + small random noise so cheap links are tried early).
    vector<vector<double>> pop(POPULATION, vector<double>(m));
    vector<double> fit(POPULATION);
    vector<char> scratch(m);
    for (int k = 0; k < POPULATION; k++) {
        for (int i = 0; i < m; i++) {
            if (k % 2 == 0) {
                pop[k][i] = coin(rng);
            } else {
                double base = links[i].cost / maxCost;
                pop[k][i] = clamp(base + noise(rng), 0.0, 1.0);
            }
        }
        fit[k] = decode(pop[k], scratch);
    }

    auto bestIndex = [&]() { return (int)(min_element(fit.begin(), fit.end()) - fit.begin()); };
    vector<double> bestKeys = pop[bestIndex()];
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

    double mutation = m > 0 ? 1.0 / m : 0.0;
    int gen = 0, stall = 0;
    for (; gen < MAX_GENERATIONS && stall < STALL_LIMIT; gen++) {
        vector<int> rank(POPULATION);
        iota(rank.begin(), rank.end(), 0);
        sort(rank.begin(), rank.end(), [&](int a, int b) { return fit[a] < fit[b]; });

        vector<vector<double>> next;
        vector<double> nextFit;
        next.reserve(POPULATION);
        nextFit.reserve(POPULATION);

        // Elitism: carry over best designs and their cached fitness unchanged.
        for (int e = 0; e < ELITE; e++) {
            next.push_back(pop[rank[e]]);
            nextFit.push_back(fit[rank[e]]);
        }

        while ((int)next.size() < POPULATION) {
            const auto& a = pop[tournament()];
            const auto& b = pop[tournament()];
            vector<double> child(m);
            for (int i = 0; i < m; i++) {
                child[i] = coin(rng) < 0.5 ? a[i] : b[i];
                if (coin(rng) < mutation) child[i] = coin(rng);
            }
            nextFit.push_back(decode(child, scratch));
            next.push_back(move(child));
        }

        pop.swap(next);
        fit.swap(nextFit);

        int bi = bestIndex();
        if (fit[bi] < bestFit - 1e-9) {
            bestFit = fit[bi];
            bestKeys = pop[bi];
            stall = 0;
        } else {
            stall++;
        }
    }

    vector<char> best;
    decode(bestKeys, best);

    auto end = chrono::steady_clock::now();
    double micros = chrono::duration<double, micro>(end - start).count();

    vector<int> bridges;
    int pieces;
    analyse(chosenList(best), bridges, pieces);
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