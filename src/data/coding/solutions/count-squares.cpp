#include <cmath>
#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    int q = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        if (x >= 0) {
            long long r = static_cast<long long>(sqrt(static_cast<double>(x)));
            while ((r + 1) * (r + 1) <= x) ++r;
            while (r * r > x) --r;
            if (r * r == x) ++q;
        }
    }

    cout << q << '\n';
    return 0;
}
