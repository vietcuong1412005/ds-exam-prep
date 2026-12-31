#include <algorithm>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    vector<int> seg(2 * n);
    int maxVal = numeric_limits<int>::min();
    int minVal = numeric_limits<int>::max();
    long long totalSum = 0;

    for (int i = 0; i < n; ++i) {
        int x;
        cin >> x;
        seg[n + i] = x;
        maxVal = max(maxVal, x);
        minVal = min(minVal, x);
        totalSum += x;
    }

    for (int i = n - 1; i >= 1; --i) {
        seg[i] = max(seg[i << 1], seg[i << 1 | 1]);
    }

    auto queryMax = [&](int l, int r) {
        int res = numeric_limits<int>::min();
        for (l = l - 1 + n, r = r + n; l < r; l >>= 1, r >>= 1) {
            if (l & 1) res = max(res, seg[l++]);
            if (r & 1) res = max(res, seg[--r]);
        }
        return res;
    };

    string token;
    cin >> token; // '*'

    while (cin >> token && token != "***") {
        if (token == "find-max") {
            cout << maxVal << '\n';
        } else if (token == "find-min") {
            cout << minVal << '\n';
        } else if (token == "sum") {
            cout << totalSum << '\n';
        } else if (token == "find-max-segment") {
            int i, j;
            cin >> i >> j;
            cout << queryMax(i, j) << '\n';
        }
    }

    return 0;
}
