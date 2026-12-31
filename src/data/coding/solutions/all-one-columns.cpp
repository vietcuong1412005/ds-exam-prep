#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    vector<char> allOne(n, 1);
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            int x;
            cin >> x;
            if (x == 0) allOne[j] = 0;
        }
    }

    int q = 0;
    for (char ok : allOne) q += ok;
    cout << q << '\n';

    return 0;
}
