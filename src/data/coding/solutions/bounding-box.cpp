#include <algorithm>
#include <iostream>
#include <limits>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    long long minX = numeric_limits<long long>::max();
    long long maxX = numeric_limits<long long>::min();
    long long minY = numeric_limits<long long>::max();
    long long maxY = numeric_limits<long long>::min();

    for (int i = 0; i < n; ++i) {
        long long x1, y1, x2, y2;
        cin >> x1 >> y1 >> x2 >> y2;

        minX = min({minX, x1, x2});
        maxX = max({maxX, x1, x2});
        minY = min({minY, y1, y2});
        maxY = max({maxY, y1, y2});
    }

    long long area = (maxX - minX) * (maxY - minY);
    cout << area << '\n';

    return 0;
}
