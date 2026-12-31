#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long n;
    if (!(cin >> n)) return 0;

    vector<long long> small, large;
    for (long long d = 1; d * d <= n; ++d) {
        if (n % d == 0) {
            small.push_back(d);
            if (d * d != n) large.push_back(n / d);
        }
    }

    vector<long long> pos = small;
    for (auto it = large.rbegin(); it != large.rend(); ++it) {
        pos.push_back(*it);
    }

    bool first = true;
    for (auto it = pos.rbegin(); it != pos.rend(); ++it) {
        if (!first) cout << ' ';
        first = false;
        cout << -(*it);
    }
    for (long long d : pos) {
        cout << ' ' << d;
    }
    cout << '\n';

    return 0;
}
